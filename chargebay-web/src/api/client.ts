import axios, { AxiosError } from 'axios';
import { getStoredToken, removeStoredToken } from '@/lib/utils';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor to add auth token
api.interceptors.request.use(
    (config) => {
        const token = getStoredToken();
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor to handle auth errors and extract data
api.interceptors.response.use(
    (response) => {
        // Extract data from API response wrapper
        if (response.data && typeof response.data === 'object' && 'data' in response.data) {
            response.data = response.data.data;
        }
        return response;
    },
    (error: AxiosError<{ message?: string; error?: string }>) => {
        if (error.response?.status === 401) {
            removeStoredToken();
            window.location.href = '/login';
        }

        // Extract error message from API response
        const message = error.response?.data?.message ||
            error.response?.data?.error ||
            error.message ||
            'An unexpected error occurred';

        return Promise.reject(new Error(message));
    }
);

export default api;
