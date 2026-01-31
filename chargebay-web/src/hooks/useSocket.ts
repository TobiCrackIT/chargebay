import { useEffect, useRef, useCallback } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:3001';

export function useSocket() {
    const socketRef = useRef<Socket | null>(null);
    const queryClient = useQueryClient();

    useEffect(() => {
        socketRef.current = io(SOCKET_URL, {
            transports: ['websocket', 'polling'],
        });

        const socket = socketRef.current;

        socket.on('connect', () => {
            console.log('🔌 Connected to real-time updates');
        });

        socket.on('disconnect', () => {
            console.log('🔌 Disconnected from real-time updates');
        });

        socket.on('booking:created', () => {
            // Invalidate availability and bookings queries
            queryClient.invalidateQueries({ queryKey: ['availability'] });
            queryClient.invalidateQueries({ queryKey: ['bookings'] });
            queryClient.invalidateQueries({ queryKey: ['myBookings'] });
        });

        socket.on('booking:cancelled', () => {
            queryClient.invalidateQueries({ queryKey: ['availability'] });
            queryClient.invalidateQueries({ queryKey: ['bookings'] });
            queryClient.invalidateQueries({ queryKey: ['myBookings'] });
        });

        socket.on('bay:updated', () => {
            queryClient.invalidateQueries({ queryKey: ['bays'] });
            queryClient.invalidateQueries({ queryKey: ['availability'] });
        });

        return () => {
            socket.disconnect();
        };
    }, [queryClient]);

    const emit = useCallback((event: string, data?: unknown) => {
        socketRef.current?.emit(event, data);
    }, []);

    return { emit };
}
