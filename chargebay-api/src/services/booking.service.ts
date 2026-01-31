import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc.js';
import timezone from 'dayjs/plugin/timezone.js';
import { and, eq, gte, lt, or, ne } from 'drizzle-orm';
import { db } from '../db/index.js';
import { bookings, chargingBays, operatingHours, users, notifications } from '../db/schema.js';
import { AppError } from '../middleware/errorHandler.js';
import { emitBookingCreated, emitBookingCancelled } from '../config/socket.js';
import { sendBookingConfirmationEmail, sendCancellationEmail } from './email.service.js';

dayjs.extend(utc);
dayjs.extend(timezone);

const UK_TIMEZONE = 'Europe/London';
const MAX_CONSECUTIVE_HOURS = 4;
const MAX_BOOKINGS_PER_WEEK = 3;
const MAX_DAYS_IN_ADVANCE = 7;
const MIN_CANCELLATION_HOURS = 1;

interface CreateBookingParams {
    userId: string;
    chargingBayId: string;
    startTime: Date;
    endTime: Date;
}

export const createBooking = async (params: CreateBookingParams) => {
    const { userId, chargingBayId, startTime, endTime } = params;

    const startDayjs = dayjs(startTime).tz(UK_TIMEZONE);
    const endDayjs = dayjs(endTime).tz(UK_TIMEZONE);
    const now = dayjs().tz(UK_TIMEZONE);

    // Validate slot duration (max 4 hours)
    const durationHours = endDayjs.diff(startDayjs, 'hour', true);
    if (durationHours < 1) {
        throw new AppError('Minimum booking duration is 1 hour', 400);
    }
    if (durationHours > MAX_CONSECUTIVE_HOURS) {
        throw new AppError(`Maximum booking duration is ${MAX_CONSECUTIVE_HOURS} hours`, 400);
    }

    // Validate booking is in the future
    if (startDayjs.isBefore(now)) {
        throw new AppError('Cannot book slots in the past', 400);
    }

    // Validate booking is within 1 week
    const maxDate = now.add(MAX_DAYS_IN_ADVANCE, 'day').endOf('day');
    if (startDayjs.isAfter(maxDate)) {
        throw new AppError(`Cannot book more than ${MAX_DAYS_IN_ADVANCE} days in advance`, 400);
    }

    // Check bay exists and is active
    const bay = await db.query.chargingBays.findFirst({
        where: and(eq(chargingBays.id, chargingBayId), eq(chargingBays.isActive, true)),
    });

    if (!bay) {
        throw new AppError('Charging bay not found or inactive', 404);
    }

    // Check operating hours
    const dayOfWeek = startDayjs.day();
    const bayHours = await db.query.operatingHours.findFirst({
        where: and(
            eq(operatingHours.chargingBayId, chargingBayId),
            eq(operatingHours.dayOfWeek, dayOfWeek)
        ),
    });

    if (bayHours?.isClosed) {
        throw new AppError('Charging bay is closed on this day', 400);
    }

    if (bayHours) {
        const openTime = startDayjs.format('YYYY-MM-DD') + ' ' + bayHours.openTime;
        const closeTime = startDayjs.format('YYYY-MM-DD') + ' ' + bayHours.closeTime;
        const openDayjs = dayjs.tz(openTime, UK_TIMEZONE);
        const closeDayjs = dayjs.tz(closeTime, UK_TIMEZONE);

        if (startDayjs.isBefore(openDayjs) || endDayjs.isAfter(closeDayjs)) {
            throw new AppError(
                `Booking must be within operating hours (${bayHours.openTime} - ${bayHours.closeTime})`,
                400
            );
        }
    }

    // Check for overlapping bookings
    const overlapping = await db.query.bookings.findFirst({
        where: and(
            eq(bookings.chargingBayId, chargingBayId),
            eq(bookings.status, 'confirmed'),
            or(
                and(lt(bookings.startTime, endTime), gte(bookings.endTime, endTime)),
                and(gte(bookings.startTime, startTime), lt(bookings.startTime, endTime)),
                and(lt(bookings.startTime, startTime), gte(bookings.endTime, endTime))
            )
        ),
    });

    if (overlapping) {
        throw new AppError('This time slot is already booked', 409);
    }

    // Check user's weekly booking limit
    const weekStart = now.startOf('week').toDate();
    const weekEnd = now.endOf('week').toDate();

    const userBookingsThisWeek = await db.query.bookings.findMany({
        where: and(
            eq(bookings.userId, userId),
            eq(bookings.status, 'confirmed'),
            gte(bookings.startTime, weekStart),
            lt(bookings.startTime, weekEnd)
        ),
    });

    if (userBookingsThisWeek.length >= MAX_BOOKINGS_PER_WEEK) {
        throw new AppError(`Maximum ${MAX_BOOKINGS_PER_WEEK} bookings per week allowed`, 400);
    }

    // Create booking
    const [booking] = await db
        .insert(bookings)
        .values({
            userId,
            chargingBayId,
            startTime,
            endTime,
            status: 'confirmed',
        })
        .returning();

    // Schedule notifications
    const startReminder = dayjs(startTime).subtract(30, 'minute').toDate();
    const endReminder = dayjs(endTime).subtract(15, 'minute').toDate();

    await db.insert(notifications).values([
        {
            bookingId: booking.id,
            type: 'start_reminder',
            scheduledFor: startReminder,
            status: 'pending',
        },
        {
            bookingId: booking.id,
            type: 'end_reminder',
            scheduledFor: endReminder,
            status: 'pending',
        },
    ]);

    // Get user details for email
    const user = await db.query.users.findFirst({
        where: eq(users.id, userId),
    });

    // Send confirmation email
    if (user) {
        const formattedStart = startDayjs.format('dddd, D MMMM YYYY [at] HH:mm');
        const formattedEnd = endDayjs.format('HH:mm');
        await sendBookingConfirmationEmail(user.email, user.name, bay.name, formattedStart, formattedEnd);
    }

    // Emit real-time event
    emitBookingCreated({
        ...booking,
        bayName: bay.name,
    });

    return booking;
};

export const cancelBooking = async (bookingId: string, userId: string, isAdmin: boolean) => {
    const booking = await db.query.bookings.findFirst({
        where: eq(bookings.id, bookingId),
        with: {
            chargingBay: true,
            user: true,
        },
    });

    if (!booking) {
        throw new AppError('Booking not found', 404);
    }

    if (!isAdmin && booking.userId !== userId) {
        throw new AppError('Not authorized to cancel this booking', 403);
    }

    if (booking.status !== 'confirmed') {
        throw new AppError('Booking is already cancelled or completed', 400);
    }

    // Check cancellation deadline (1 hour before)
    const now = dayjs().tz(UK_TIMEZONE);
    const startDayjs = dayjs(booking.startTime).tz(UK_TIMEZONE);

    if (!isAdmin && startDayjs.diff(now, 'hour', true) < MIN_CANCELLATION_HOURS) {
        throw new AppError(
            `Cannot cancel within ${MIN_CANCELLATION_HOURS} hour of start time`,
            400
        );
    }

    // Update booking status
    await db
        .update(bookings)
        .set({
            status: 'cancelled',
            cancelledAt: new Date(),
            updatedAt: new Date(),
        })
        .where(eq(bookings.id, bookingId));

    // Cancel pending notifications
    await db
        .update(notifications)
        .set({ status: 'failed' })
        .where(and(eq(notifications.bookingId, bookingId), eq(notifications.status, 'pending')));

    // Send cancellation email
    if (booking.user) {
        const formattedStart = startDayjs.format('dddd, D MMMM YYYY [at] HH:mm');
        await sendCancellationEmail(
            booking.user.email,
            booking.user.name,
            booking.chargingBay.name,
            formattedStart
        );
    }

    // Emit real-time event
    emitBookingCancelled(bookingId);

    return { success: true };
};

export const getAvailability = async (date: string, bayId?: string) => {
    const targetDate = dayjs.tz(date, UK_TIMEZONE);
    const now = dayjs().tz(UK_TIMEZONE);

    // Get all active bays
    const baysQuery = bayId
        ? and(eq(chargingBays.id, bayId), eq(chargingBays.isActive, true))
        : eq(chargingBays.isActive, true);

    const activeBays = await db.query.chargingBays.findMany({
        where: baysQuery,
        with: {
            operatingHours: true,
        },
    });

    const slots: Array<{
        bayId: string;
        bayName: string;
        startTime: string;
        endTime: string;
        isAvailable: boolean;
    }> = [];

    for (const bay of activeBays) {
        const dayOfWeek = targetDate.day();
        const hours = bay.operatingHours.find((h) => h.dayOfWeek === dayOfWeek);

        if (!hours || hours.isClosed) continue;

        const openTime = dayjs.tz(`${date} ${hours.openTime}`, UK_TIMEZONE);
        const closeTime = dayjs.tz(`${date} ${hours.closeTime}`, UK_TIMEZONE);

        // Get bookings for this bay on this date
        const dayStart = targetDate.startOf('day').toDate();
        const dayEnd = targetDate.endOf('day').toDate();

        const dayBookings = await db.query.bookings.findMany({
            where: and(
                eq(bookings.chargingBayId, bay.id),
                eq(bookings.status, 'confirmed'),
                gte(bookings.startTime, dayStart),
                lt(bookings.endTime, dayEnd)
            ),
        });

        // Generate hourly slots
        let current = openTime;
        while (current.isBefore(closeTime)) {
            const slotEnd = current.add(1, 'hour');
            const slotStart = current;

            // Check if slot is in the past
            const isPast = slotStart.isBefore(now);

            // Check if slot overlaps with any booking
            const isBooked = dayBookings.some((booking) => {
                const bookingStart = dayjs(booking.startTime);
                const bookingEnd = dayjs(booking.endTime);
                return slotStart.isBefore(bookingEnd) && slotEnd.isAfter(bookingStart);
            });

            slots.push({
                bayId: bay.id,
                bayName: bay.name,
                startTime: slotStart.toISOString(),
                endTime: slotEnd.toISOString(),
                isAvailable: !isPast && !isBooked,
            });

            current = slotEnd;
        }
    }

    return slots;
};

export const getUserBookings = async (userId: string) => {
    const userBookings = await db.query.bookings.findMany({
        where: and(eq(bookings.userId, userId), ne(bookings.status, 'cancelled')),
        with: {
            chargingBay: true,
        },
        orderBy: (bookings, { asc }) => [asc(bookings.startTime)],
    });

    return userBookings;
};

export const getAllBookings = async () => {
    const allBookings = await db.query.bookings.findMany({
        with: {
            chargingBay: true,
            user: {
                columns: {
                    id: true,
                    name: true,
                    email: true,
                },
            },
        },
        orderBy: (bookings, { desc }) => [desc(bookings.startTime)],
    });

    return allBookings;
};
