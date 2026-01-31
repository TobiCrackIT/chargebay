import api from './client';
import type {
    AuthResponse,
    User,
    ChargingBay,
    Booking,
    Invitation,
    LoginForm,
    RegisterForm,
    InviteForm,
    CreateBayForm,
    CreateBookingForm,
    OperatingHours,
    AvailabilityResponse,
} from '@/types';

// Auth endpoints
export const authApi = {
    login: async (data: LoginForm): Promise<AuthResponse> => {
        const response = await api.post<AuthResponse>('/auth/login', data);
        return response.data;
    },

    register: async (data: RegisterForm): Promise<AuthResponse> => {
        const response = await api.post<AuthResponse>('/auth/register', data);
        return response.data;
    },

    validateInvitation: async (token: string): Promise<{ email: string; role: string }> => {
        const response = await api.get<{ email: string; role: string }>(`/auth/invite/${token}`);
        return response.data;
    },

    invite: async (data: InviteForm): Promise<Invitation> => {
        const response = await api.post<Invitation>('/auth/invite', data);
        return response.data;
    },

    getMe: async (): Promise<User> => {
        const response = await api.get<User>('/auth/me');
        return response.data;
    },
};

// User endpoints
export const userApi = {
    getAll: async (): Promise<User[]> => {
        const response = await api.get<User[]>('/users');
        return response.data;
    },

    getById: async (id: string): Promise<User> => {
        const response = await api.get<User>(`/users/${id}`);
        return response.data;
    },

    updateProfile: async (data: { name: string }): Promise<User> => {
        const response = await api.patch<User>('/users/me', data);
        return response.data;
    },

    updatePassword: async (data: { currentPassword: string; newPassword: string }): Promise<void> => {
        await api.patch('/users/me/password', data);
    },

    updateRole: async (id: string, role: 'user' | 'admin'): Promise<User> => {
        const response = await api.patch<User>(`/users/${id}`, { role });
        return response.data;
    },

    delete: async (id: string): Promise<void> => {
        await api.delete(`/users/${id}`);
    },

    getInvitations: async (): Promise<Invitation[]> => {
        const response = await api.get<Invitation[]>('/users/invitations');
        return response.data;
    },

    invite: async (data: InviteForm): Promise<Invitation> => {
        const response = await api.post<Invitation>('/auth/invite', data);
        return response.data;
    },

    revokeInvitation: async (id: string): Promise<void> => {
        await api.delete(`/users/invitations/${id}`);
    },
};

// Bay endpoints
export const bayApi = {
    getAll: async (): Promise<ChargingBay[]> => {
        const response = await api.get<ChargingBay[]>('/bays');
        return response.data;
    },

    getById: async (id: string): Promise<ChargingBay> => {
        const response = await api.get<ChargingBay>(`/bays/${id}`);
        return response.data;
    },

    create: async (data: CreateBayForm): Promise<ChargingBay> => {
        const response = await api.post<ChargingBay>('/bays', data);
        return response.data;
    },

    update: async (id: string, data: Partial<CreateBayForm & { isActive: boolean }>): Promise<ChargingBay> => {
        const response = await api.patch<ChargingBay>(`/bays/${id}`, data);
        return response.data;
    },

    delete: async (id: string): Promise<void> => {
        await api.delete(`/bays/${id}`);
    },

    getOperatingHours: async (id: string): Promise<OperatingHours[]> => {
        const response = await api.get<OperatingHours[]>(`/bays/${id}/hours`);
        return response.data;
    },

    updateOperatingHours: async (
        id: string,
        dayOfWeek: string,
        data: { openTime: string; closeTime: string; isClosed: boolean }
    ): Promise<OperatingHours> => {
        const response = await api.patch<OperatingHours>(
            `/bays/${id}/hours/${dayOfWeek}`,
            data
        );
        return response.data;
    },

    setOperatingHours: async (id: string, hours: OperatingHours[]): Promise<OperatingHours[]> => {
        const response = await api.put<OperatingHours[]>(`/bays/${id}/hours`, { hours });
        return response.data;
    },
};

// Booking endpoints
export const bookingApi = {
    getAvailability: async (bayId: string, date: string): Promise<AvailabilityResponse> => {
        const response = await api.get<AvailabilityResponse>(
            `/bookings/availability?bayId=${bayId}&date=${date}`
        );
        return response.data;
    },

    getMyBookings: async (): Promise<Booking[]> => {
        const response = await api.get<Booking[]>('/bookings/me');
        return response.data;
    },

    getAll: async (): Promise<Booking[]> => {
        const response = await api.get<Booking[]>('/bookings');
        return response.data;
    },

    create: async (data: CreateBookingForm): Promise<Booking> => {
        const response = await api.post<Booking>('/bookings', data);
        return response.data;
    },

    cancel: async (id: string): Promise<void> => {
        await api.delete(`/bookings/${id}`);
    },
};
