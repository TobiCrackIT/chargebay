import { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { chargingBays, operatingHours } from '../db/schema.js';
import { AppError } from '../middleware/errorHandler.js';
import { emitBayUpdated } from '../config/socket.js';
import type { CreateBayInput, UpdateBayInput, SetOperatingHoursInput } from '../validators/index.js';

export const getAllBays = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const bays = await db.query.chargingBays.findMany({
            with: {
                operatingHours: true,
            },
            orderBy: (chargingBays, { asc }) => [asc(chargingBays.name)],
        });

        res.json({
            success: true,
            data: bays,
        });
    } catch (error) {
        next(error);
    }
};

export const getBay = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = req.params.id as string;

        const bay = await db.query.chargingBays.findFirst({
            where: eq(chargingBays.id, id),
            with: {
                operatingHours: true,
            },
        });

        if (!bay) {
            throw new AppError('Charging bay not found', 404);
        }

        res.json({
            success: true,
            data: bay,
        });
    } catch (error) {
        next(error);
    }
};

export const createBay = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { name, description } = req.body as CreateBayInput;

        const [bay] = await db
            .insert(chargingBays)
            .values({
                name,
                description,
                isActive: true,
            })
            .returning();

        // Create default operating hours (9 AM - 6 PM, Mon-Fri)
        const defaultHours = [];
        for (let day = 0; day <= 6; day++) {
            defaultHours.push({
                chargingBayId: bay.id,
                dayOfWeek: day,
                openTime: '09:00',
                closeTime: '18:00',
                isClosed: day === 0 || day === 6, // Closed on weekends
            });
        }

        await db.insert(operatingHours).values(defaultHours);

        const createdBay = await db.query.chargingBays.findFirst({
            where: eq(chargingBays.id, bay.id),
            with: {
                operatingHours: true,
            },
        });

        res.status(201).json({
            success: true,
            data: createdBay,
        });
    } catch (error) {
        next(error);
    }
};

export const updateBay = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = req.params.id as string;
        const updates = req.body as UpdateBayInput;

        const [updatedBay] = await db
            .update(chargingBays)
            .set({ ...updates, updatedAt: new Date() })
            .where(eq(chargingBays.id, id))
            .returning();

        if (!updatedBay) {
            throw new AppError('Charging bay not found', 404);
        }

        const bayWithHours = await db.query.chargingBays.findFirst({
            where: eq(chargingBays.id, id),
            with: {
                operatingHours: true,
            },
        });

        emitBayUpdated(bayWithHours);

        res.json({
            success: true,
            data: bayWithHours,
        });
    } catch (error) {
        next(error);
    }
};

export const deleteBay = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = req.params.id as string;

        // Soft delete - just deactivate
        const [bay] = await db
            .update(chargingBays)
            .set({ isActive: false, updatedAt: new Date() })
            .where(eq(chargingBays.id, id))
            .returning();

        if (!bay) {
            throw new AppError('Charging bay not found', 404);
        }

        emitBayUpdated(bay);

        res.json({
            success: true,
            message: 'Charging bay deactivated successfully',
        });
    } catch (error) {
        next(error);
    }
};

export const getOperatingHours = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = req.params.id as string;

        const hours = await db.query.operatingHours.findMany({
            where: eq(operatingHours.chargingBayId, id),
            orderBy: (operatingHours, { asc }) => [asc(operatingHours.dayOfWeek)],
        });

        res.json({
            success: true,
            data: hours,
        });
    } catch (error) {
        next(error);
    }
};

export const setOperatingHours = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = req.params.id as string;
        const { hours } = req.body as SetOperatingHoursInput;

        // Check bay exists
        const bay = await db.query.chargingBays.findFirst({
            where: eq(chargingBays.id, id),
        });

        if (!bay) {
            throw new AppError('Charging bay not found', 404);
        }

        // Delete existing hours
        await db.delete(operatingHours).where(eq(operatingHours.chargingBayId, id));

        // Insert new hours
        const newHours = hours.map((h) => ({
            chargingBayId: id,
            dayOfWeek: h.dayOfWeek,
            openTime: h.openTime,
            closeTime: h.closeTime,
            isClosed: h.isClosed,
        }));

        await db.insert(operatingHours).values(newHours);

        const updatedHours = await db.query.operatingHours.findMany({
            where: eq(operatingHours.chargingBayId, id),
            orderBy: (operatingHours, { asc }) => [asc(operatingHours.dayOfWeek)],
        });

        const bayWithHours = await db.query.chargingBays.findFirst({
            where: eq(chargingBays.id, id),
            with: {
                operatingHours: true,
            },
        });

        emitBayUpdated(bayWithHours);

        res.json({
            success: true,
            data: updatedHours,
        });
    } catch (error) {
        next(error);
    }
};
