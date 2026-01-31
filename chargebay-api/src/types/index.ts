import { User } from '../db/schema.js';

export interface JwtPayload {
    userId: string;
    email: string;
    role: 'admin' | 'user';
}

export interface AuthenticatedUser {
    id: string;
    email: string;
    name: string;
    role: 'admin' | 'user';
}

declare global {
    namespace Express {
        interface User extends AuthenticatedUser { }
    }
}

export interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
}

export interface PaginationParams {
    page?: number;
    limit?: number;
}

export interface PaginatedResponse<T> {
    items: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export interface TimeSlot {
    startTime: Date;
    endTime: Date;
    isAvailable: boolean;
    bayId: string;
    bayName: string;
}

export interface AvailabilityQuery {
    date: string; // ISO date string
    bayId?: string;
}
