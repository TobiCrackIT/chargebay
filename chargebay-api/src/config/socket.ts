import { Server as SocketServer } from 'socket.io';
import type { Server as HttpServer } from 'http';
import { env } from './env.js';

let io: SocketServer | null = null;

export const initializeSocket = (server: HttpServer): SocketServer => {
    io = new SocketServer(server, {
        cors: {
            origin: env.FRONTEND_URL,
            methods: ['GET', 'POST'],
            credentials: true,
        },
    });

    io.on('connection', (socket) => {
        console.log(`🔌 Client connected: ${socket.id}`);

        // Join the bookings room for real-time updates
        socket.join('bookings');

        socket.on('disconnect', () => {
            console.log(`🔌 Client disconnected: ${socket.id}`);
        });
    });

    return io;
};

export const getIO = (): SocketServer => {
    if (!io) {
        throw new Error('Socket.io not initialized');
    }
    return io;
};

// Emit booking events
export const emitBookingCreated = (booking: unknown) => {
    if (io) {
        io.to('bookings').emit('booking:created', booking);
    }
};

export const emitBookingCancelled = (bookingId: string) => {
    if (io) {
        io.to('bookings').emit('booking:cancelled', { bookingId });
    }
};

export const emitBayUpdated = (bay: unknown) => {
    if (io) {
        io.to('bookings').emit('bay:updated', bay);
    }
};
