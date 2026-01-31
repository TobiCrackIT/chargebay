import { Request, Response, NextFunction } from 'express';
import passport from 'passport';
import type { AuthenticatedUser } from '../types/index.js';

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
    passport.authenticate('jwt', { session: false }, (err: Error | null, user: AuthenticatedUser | false) => {
        if (err) {
            return res.status(500).json({ success: false, error: 'Authentication error' });
        }

        if (!user) {
            return res.status(401).json({ success: false, error: 'Unauthorized' });
        }

        req.user = user;
        next();
    })(req, res, next);
};

export const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
    }

    if (req.user.role !== 'admin') {
        return res.status(403).json({ success: false, error: 'Forbidden: Admin access required' });
    }

    next();
};

export const requireAuth = [authenticate];
export const requireAdminAuth = [authenticate, requireAdmin];
