import { Request, Response, NextFunction } from 'express';
import {
    createBooking,
    cancelBooking,
    getAvailability,
    getUserBookings,
    getAllBookings,
} from '../services/booking.service.js';
import { emitBookingCreated, emitBookingCancelled } from '../config/socket.js';
import type { CreateBookingInput, AvailabilityQueryInput } from '../validators/index.js';

export const create = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { chargingBayId, startTime, endTime } = req.body as CreateBookingInput;
        const userId = req.user!.id;

        const booking = await createBooking({
            userId,
            chargingBayId,
            startTime: new Date(startTime),
            endTime: new Date(endTime),
        });

        // Emit real-time update
        emitBookingCreated(booking);

        res.status(201).json({
            success: true,
            data: booking,
        });
    } catch (error) {
        next(error);
    }
};

export const cancel = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = req.params.id as string;
        const userId = req.user!.id;
        const isAdmin = req.user!.role === 'admin';

        await cancelBooking(id, userId, isAdmin);

        // Emit real-time update
        emitBookingCancelled(id);

        res.json({
            success: true,
            message: 'Booking cancelled successfully',
        });
    } catch (error) {
        next(error);
    }
};

export const availability = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { date, bayId } = (req as any).validatedQuery || req.query as unknown as AvailabilityQueryInput;

        const slots = await getAvailability(date, bayId);

        res.json({
            success: true,
            data: slots,
        });
    } catch (error) {
        next(error);
    }
};

export const myBookings = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;

        const bookings = await getUserBookings(userId);

        res.json({
            success: true,
            data: bookings,
        });
    } catch (error) {
        next(error);
    }
};

export const listAll = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const bookings = await getAllBookings();

        res.json({
            success: true,
            data: bookings,
        });
    } catch (error) {
        next(error);
    }
};
