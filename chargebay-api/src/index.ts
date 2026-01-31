import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createServer } from 'http';
import { env } from './config/env.js';
import passport from './config/passport.js';
import { initializeSocket } from './config/socket.js';
import routes from './routes/index.js';
import { errorHandler, notFound } from './middleware/index.js';
import { startReminderJob, startBookingCompletionJob } from './jobs/index.js';

const app = express();
const server = createServer(app);

// Initialize Socket.io
initializeSocket(server);

// Middleware
app.use(helmet());
app.use(
    cors({
        origin: env.FRONTEND_URL,
        credentials: true,
    })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(passport.initialize());

// Routes
app.use('/api', routes);

// Error handling
app.use(notFound);
app.use(errorHandler);

// Start server
const PORT = parseInt(env.PORT, 10);

server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📍 Environment: ${env.NODE_ENV}`);
    console.log(`🌐 Frontend URL: ${env.FRONTEND_URL}`);

    // Start background jobs
    if (env.NODE_ENV !== 'test') {
        startReminderJob();
        startBookingCompletionJob();
    }
});

export { app, server };
