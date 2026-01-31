import cron from 'node-cron';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc.js';
import timezone from 'dayjs/plugin/timezone.js';
import { and, eq, lte, gte } from 'drizzle-orm';
import { db } from '../db/index.js';
import { notifications, bookings, users, chargingBays } from '../db/schema.js';
import { sendReminderEmail } from '../services/email.service.js';

dayjs.extend(utc);
dayjs.extend(timezone);

const UK_TIMEZONE = 'Europe/London';

export const startReminderJob = () => {
    // Run every minute
    cron.schedule('* * * * *', async () => {
        try {
            const now = dayjs().tz(UK_TIMEZONE);
            const oneMinuteFromNow = now.add(1, 'minute');

            // Find pending notifications scheduled for the next minute
            const pendingNotifications = await db.query.notifications.findMany({
                where: and(
                    eq(notifications.status, 'pending'),
                    lte(notifications.scheduledFor, oneMinuteFromNow.toDate()),
                    gte(notifications.scheduledFor, now.subtract(1, 'minute').toDate())
                ),
                with: {
                    booking: {
                        with: {
                            user: true,
                            chargingBay: true,
                        },
                    },
                },
            });

            for (const notification of pendingNotifications) {
                try {
                    const { booking } = notification;

                    // Skip if booking was cancelled
                    if (booking.status !== 'confirmed') {
                        await db
                            .update(notifications)
                            .set({ status: 'failed' })
                            .where(eq(notifications.id, notification.id));
                        continue;
                    }

                    const user = booking.user;
                    const bay = booking.chargingBay;

                    if (!user || !bay) continue;

                    const type = notification.type === 'start_reminder' ? 'start' : 'end';
                    const time =
                        type === 'start'
                            ? dayjs(booking.startTime).tz(UK_TIMEZONE).format('HH:mm')
                            : dayjs(booking.endTime).tz(UK_TIMEZONE).format('HH:mm');

                    await sendReminderEmail(user.email, user.name, bay.name, type, time);

                    // Mark as sent
                    await db
                        .update(notifications)
                        .set({ status: 'sent', sentAt: new Date() })
                        .where(eq(notifications.id, notification.id));

                    console.log(`📧 Sent ${type} reminder to ${user.email}`);
                } catch (error) {
                    console.error(`Failed to send notification ${notification.id}:`, error);

                    // Mark as failed
                    await db
                        .update(notifications)
                        .set({ status: 'failed' })
                        .where(eq(notifications.id, notification.id));
                }
            }
        } catch (error) {
            console.error('Reminder job error:', error);
        }
    });

    console.log('⏰ Reminder job started (runs every minute)');
};

// Job to mark past bookings as completed
export const startBookingCompletionJob = () => {
    // Run every 5 minutes
    cron.schedule('*/5 * * * *', async () => {
        try {
            const now = new Date();

            // Mark bookings that have ended as completed
            await db
                .update(bookings)
                .set({ status: 'completed', updatedAt: now })
                .where(and(eq(bookings.status, 'confirmed'), lte(bookings.endTime, now)));
        } catch (error) {
            console.error('Booking completion job error:', error);
        }
    });

    console.log('⏰ Booking completion job started (runs every 5 minutes)');
};
