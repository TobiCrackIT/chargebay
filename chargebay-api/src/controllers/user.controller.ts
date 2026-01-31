import { Request, Response, NextFunction } from 'express';
import { eq, ne } from 'drizzle-orm';
import { db } from '../db/index.js';
import { users, bookings } from '../db/schema.js';
import { AppError } from '../middleware/errorHandler.js';

export const getAllUsers = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const allUsers = await db.query.users.findMany({
            columns: {
                id: true,
                email: true,
                name: true,
                role: true,
                emailVerified: true,
                createdAt: true,
            },
            orderBy: (users, { asc }) => [asc(users.name)],
        });

        res.json({
            success: true,
            data: allUsers,
        });
    } catch (error) {
        next(error);
    }
};

export const getUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = req.params.id as string;

        const user = await db.query.users.findFirst({
            where: eq(users.id, id),
            columns: {
                id: true,
                email: true,
                name: true,
                role: true,
                emailVerified: true,
                createdAt: true,
            },
        });

        if (!user) {
            throw new AppError('User not found', 404);
        }

        res.json({
            success: true,
            data: user,
        });
    } catch (error) {
        next(error);
    }
};

export const updateUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = req.params.id as string;
        const { name } = req.body;
        const currentUser = req.user!;

        // Users can only update themselves, admins can update anyone
        if (currentUser.role !== 'admin' && currentUser.id !== id) {
            throw new AppError('Not authorized to update this user', 403);
        }

        const [updatedUser] = await db
            .update(users)
            .set({ name, updatedAt: new Date() })
            .where(eq(users.id, id))
            .returning({
                id: users.id,
                email: users.email,
                name: users.name,
                role: users.role,
            });

        if (!updatedUser) {
            throw new AppError('User not found', 404);
        }

        res.json({
            success: true,
            data: updatedUser,
        });
    } catch (error) {
        next(error);
    }
};

export const deleteUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = req.params.id as string;
        const currentUser = req.user!;

        // Prevent deleting self
        if (currentUser.id === id) {
            throw new AppError('Cannot delete your own account', 400);
        }

        // Check if user exists
        const user = await db.query.users.findFirst({
            where: eq(users.id, id),
        });

        if (!user) {
            throw new AppError('User not found', 404);
        }

        // Cancel all future bookings
        const now = new Date();
        await db
            .update(bookings)
            .set({ status: 'cancelled', cancelledAt: now, updatedAt: now })
            .where(eq(bookings.userId, id));

        // Delete user
        await db.delete(users).where(eq(users.id, id));

        res.json({
            success: true,
            message: 'User deleted successfully',
        });
    } catch (error) {
        next(error);
    }
};
