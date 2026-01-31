import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import dayjs from 'dayjs';
import { eq, and } from 'drizzle-orm';
import passport from 'passport';
import { db } from '../db/index.js';
import { users, invitations } from '../db/schema.js';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { sendInvitationEmail } from '../services/email.service.js';
import type { LoginInput, RegisterInput, InviteInput } from '../validators/index.js';
import type { AuthenticatedUser, JwtPayload } from '../types/index.js';

// Parse JWT_EXPIRES_IN to seconds (e.g., '14d' -> 14 * 24 * 60 * 60)
const parseExpiresIn = (expiresIn: string): number => {
    const match = expiresIn.match(/^(\d+)([dhms])$/);
    if (!match) return 14 * 24 * 60 * 60; // Default 14 days
    const value = parseInt(match[1], 10);
    const unit = match[2];
    switch (unit) {
        case 'd': return value * 24 * 60 * 60;
        case 'h': return value * 60 * 60;
        case 'm': return value * 60;
        case 's': return value;
        default: return 14 * 24 * 60 * 60;
    }
};

const generateToken = (user: AuthenticatedUser): string => {
    const payload: JwtPayload = {
        userId: user.id,
        email: user.email,
        role: user.role,
    };

    return jwt.sign(payload, env.JWT_SECRET, { expiresIn: parseExpiresIn(env.JWT_EXPIRES_IN) });
};

export const login = (req: Request, res: Response, next: NextFunction) => {
    passport.authenticate(
        'local',
        { session: false },
        (err: Error | null, user: AuthenticatedUser | false, info: { message: string }) => {
            if (err) {
                return next(err);
            }

            if (!user) {
                return res.status(401).json({
                    success: false,
                    error: info?.message || 'Invalid credentials',
                });
            }

            const token = generateToken(user);

            res.json({
                success: true,
                data: {
                    token,
                    user: {
                        id: user.id,
                        email: user.email,
                        name: user.name,
                        role: user.role,
                    },
                },
            });
        }
    )(req, res, next);
};

export const register = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { token, name, password } = req.body as RegisterInput;

        // Find valid invitation
        const invitation = await db.query.invitations.findFirst({
            where: and(eq(invitations.token, token), eq(invitations.status, 'pending')),
        });

        if (!invitation) {
            throw new AppError('Invalid or expired invitation', 400);
        }

        if (dayjs().isAfter(dayjs(invitation.expiresAt))) {
            // Mark as expired
            await db
                .update(invitations)
                .set({ status: 'expired' })
                .where(eq(invitations.id, invitation.id));
            throw new AppError('Invitation has expired', 400);
        }

        // Check if user already exists
        const existingUser = await db.query.users.findFirst({
            where: eq(users.email, invitation.email.toLowerCase()),
        });

        if (existingUser) {
            throw new AppError('An account with this email already exists', 409);
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Create user
        const [newUser] = await db
            .insert(users)
            .values({
                email: invitation.email.toLowerCase(),
                passwordHash,
                name,
                role: invitation.role,
                emailVerified: true, // Verified via invitation
            })
            .returning();

        // Mark invitation as accepted
        await db
            .update(invitations)
            .set({ status: 'accepted', acceptedAt: new Date() })
            .where(eq(invitations.id, invitation.id));

        const authenticatedUser: AuthenticatedUser = {
            id: newUser.id,
            email: newUser.email,
            name: newUser.name,
            role: newUser.role,
        };

        const jwtToken = generateToken(authenticatedUser);

        res.status(201).json({
            success: true,
            data: {
                token: jwtToken,
                user: authenticatedUser,
            },
        });
    } catch (error) {
        next(error);
    }
};

export const invite = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email, role } = req.body as InviteInput;
        const inviter = req.user!;

        // Check if user already exists
        const existingUser = await db.query.users.findFirst({
            where: eq(users.email, email.toLowerCase()),
        });

        if (existingUser) {
            throw new AppError('A user with this email already exists', 409);
        }

        // Check for existing pending invitation
        const existingInvitation = await db.query.invitations.findFirst({
            where: and(eq(invitations.email, email.toLowerCase()), eq(invitations.status, 'pending')),
        });

        if (existingInvitation) {
            throw new AppError('An invitation has already been sent to this email', 409);
        }

        // Create invitation
        const token = uuidv4();
        const expiresAt = dayjs().add(7, 'day').toDate();

        const [invitation] = await db
            .insert(invitations)
            .values({
                email: email.toLowerCase(),
                role,
                token,
                invitedBy: inviter.id,
                expiresAt,
                status: 'pending',
            })
            .returning();

        // Send invitation email
        await sendInvitationEmail(email, inviter.name, token, role);

        res.status(201).json({
            success: true,
            data: {
                id: invitation.id,
                email: invitation.email,
                role: invitation.role,
                expiresAt: invitation.expiresAt,
            },
        });
    } catch (error) {
        next(error);
    }
};

export const validateInvitation = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const token = req.params.token as string;

        const invitation = await db.query.invitations.findFirst({
            where: and(eq(invitations.token, token), eq(invitations.status, 'pending')),
        });

        if (!invitation) {
            throw new AppError('Invalid or expired invitation', 400);
        }

        if (dayjs().isAfter(dayjs(invitation.expiresAt))) {
            await db
                .update(invitations)
                .set({ status: 'expired' })
                .where(eq(invitations.id, invitation.id));
            throw new AppError('Invitation has expired', 400);
        }

        res.json({
            success: true,
            data: {
                email: invitation.email,
                role: invitation.role,
            },
        });
    } catch (error) {
        next(error);
    }
};

export const getMe = async (req: Request, res: Response) => {
    const user = req.user!;

    res.json({
        success: true,
        data: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
        },
    });
};
