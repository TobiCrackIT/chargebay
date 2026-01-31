import { z } from 'zod';

// Auth schemas
export const loginSchema = z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const registerSchema = z.object({
    token: z.string().min(1, 'Invitation token is required'),
    name: z.string().min(2, 'Name must be at least 2 characters').max(100),
    password: z
        .string()
        .min(8, 'Password must be at least 8 characters')
        .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
        .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
        .regex(/[0-9]/, 'Password must contain at least one number'),
});

export const inviteSchema = z.object({
    email: z.string().email('Invalid email address'),
    role: z.enum(['admin', 'user']).default('user'),
});

// User schemas
export const updateUserSchema = z.object({
    name: z.string().min(2).max(100).optional(),
});

// Charging bay schemas
export const createBaySchema = z.object({
    name: z.string().min(1, 'Name is required').max(100),
    description: z.string().max(500).optional(),
});

export const updateBaySchema = z.object({
    name: z.string().min(1).max(100).optional(),
    description: z.string().max(500).optional(),
    isActive: z.boolean().optional(),
});

// Operating hours schema
export const operatingHourSchema = z.object({
    dayOfWeek: z.number().min(0).max(6),
    openTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid time format (HH:MM)'),
    closeTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid time format (HH:MM)'),
    isClosed: z.boolean().default(false),
});

export const setOperatingHoursSchema = z.object({
    hours: z.array(operatingHourSchema).length(7, 'Must provide hours for all 7 days'),
});

// Booking schemas
export const createBookingSchema = z.object({
    chargingBayId: z.string().uuid('Invalid bay ID'),
    startTime: z.string().datetime('Invalid start time'),
    endTime: z.string().datetime('Invalid end time'),
});

export const availabilityQuerySchema = z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
    bayId: z.string().uuid().optional(),
});

// Types
export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type InviteInput = z.infer<typeof inviteSchema>;
export type CreateBayInput = z.infer<typeof createBaySchema>;
export type UpdateBayInput = z.infer<typeof updateBaySchema>;
export type SetOperatingHoursInput = z.infer<typeof setOperatingHoursSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type AvailabilityQueryInput = z.infer<typeof availabilityQuerySchema>;
