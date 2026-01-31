// User types
export interface User {
    id: string;
    email: string;
    name: string;
    role: 'admin' | 'user';
    emailVerified?: boolean;
    createdAt?: string;
}

export interface AuthResponse {
    token: string;
    user: User;
}

// Invitation types
export interface Invitation {
    id: string;
    email: string;
    role: 'admin' | 'user';
    expiresAt: string;
    status: 'pending' | 'accepted' | 'expired';
}

// Charging bay types
export interface OperatingHours {
    id: string;
    bayId: string;
    dayOfWeek: string;
    openTime: string;
    closeTime: string;
    isClosed: boolean;
}

export interface ChargingBay {
    id: string;
    name: string;
    location: string;
    description?: string;
    isActive: boolean;
    operatingHours?: OperatingHours[];
    createdAt: string;
}

// Booking types
export interface Booking {
    id: string;
    userId: string;
    bayId: string;
    startTime: string;
    endTime: string;
    status: 'confirmed' | 'cancelled' | 'completed';
    cancelledAt?: string;
    createdAt: string;
    bay?: ChargingBay;
    user?: User;
}

export interface TimeSlot {
    startTime: string;
    endTime: string;
    isAvailable: boolean;
}

export interface AvailabilityResponse {
    date: string;
    bayId: string;
    slots: TimeSlot[];
    availableCount: number;
    bookedCount: number;
}

// API response types
export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
    details?: Array<{ field: string; message: string }>;
}

// Form types
export interface LoginForm {
    email: string;
    password: string;
}

export interface RegisterForm {
    token: string;
    name: string;
    password: string;
}

export interface InviteForm {
    email: string;
    role: 'admin' | 'user';
}

export interface CreateBayForm {
    name: string;
    location: string;
    description?: string;
}

export interface CreateBookingForm {
    bayId: string;
    startTime: string;
    endTime: string;
}
