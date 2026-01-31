import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import { Strategy as JwtStrategy, ExtractJwt } from 'passport-jwt';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { users } from '../db/schema.js';
import { env } from './env.js';
import type { JwtPayload, AuthenticatedUser } from '../types/index.js';

// Local Strategy for login
passport.use(
    new LocalStrategy(
        {
            usernameField: 'email',
            passwordField: 'password',
        },
        async (email, password, done) => {
            try {
                const user = await db.query.users.findFirst({
                    where: eq(users.email, email.toLowerCase()),
                });

                if (!user) {
                    return done(null, false, { message: 'Invalid email or password' });
                }

                const isValidPassword = await bcrypt.compare(password, user.passwordHash);

                if (!isValidPassword) {
                    return done(null, false, { message: 'Invalid email or password' });
                }

                const authenticatedUser: AuthenticatedUser = {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    role: user.role,
                };

                return done(null, authenticatedUser);
            } catch (error) {
                return done(error);
            }
        }
    )
);

// JWT Strategy for protected routes
passport.use(
    new JwtStrategy(
        {
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            secretOrKey: env.JWT_SECRET,
        },
        async (payload: JwtPayload, done) => {
            try {
                const user = await db.query.users.findFirst({
                    where: eq(users.id, payload.userId),
                });

                if (!user) {
                    return done(null, false);
                }

                const authenticatedUser: AuthenticatedUser = {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    role: user.role,
                };

                return done(null, authenticatedUser);
            } catch (error) {
                return done(error);
            }
        }
    )
);

export default passport;
