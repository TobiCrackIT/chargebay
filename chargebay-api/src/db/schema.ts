import { pgTable, uuid, varchar, text, boolean, timestamp, integer, time, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const userRoleEnum = pgEnum('user_role', ['admin', 'user']);
export const invitationStatusEnum = pgEnum('invitation_status', ['pending', 'accepted', 'expired']);
export const bookingStatusEnum = pgEnum('booking_status', ['confirmed', 'cancelled', 'completed']);
export const notificationTypeEnum = pgEnum('notification_type', ['start_reminder', 'end_reminder', 'confirmation']);
export const notificationStatusEnum = pgEnum('notification_status', ['pending', 'sent', 'failed']);

// Users table
export const users = pgTable('users', {
    id: uuid('id').primaryKey().defaultRandom(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    role: userRoleEnum('role').notNull().default('user'),
    emailVerified: boolean('email_verified').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// Invitations table
export const invitations = pgTable('invitations', {
    id: uuid('id').primaryKey().defaultRandom(),
    email: varchar('email', { length: 255 }).notNull(),
    role: userRoleEnum('role').notNull().default('user'),
    token: varchar('token', { length: 255 }).notNull().unique(),
    invitedBy: uuid('invited_by').notNull().references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
    status: invitationStatusEnum('status').notNull().default('pending'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// Charging bays table
export const chargingBays = pgTable('charging_bays', {
    id: uuid('id').primaryKey().defaultRandom(),
    name: varchar('name', { length: 255 }).notNull(),
    description: text('description'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// Operating hours table
export const operatingHours = pgTable('operating_hours', {
    id: uuid('id').primaryKey().defaultRandom(),
    chargingBayId: uuid('charging_bay_id').notNull().references(() => chargingBays.id, { onDelete: 'cascade' }),
    dayOfWeek: integer('day_of_week').notNull(), // 0 = Sunday, 6 = Saturday
    openTime: time('open_time').notNull(),
    closeTime: time('close_time').notNull(),
    isClosed: boolean('is_closed').notNull().default(false),
});

// Bookings table
export const bookings = pgTable('bookings', {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    chargingBayId: uuid('charging_bay_id').notNull().references(() => chargingBays.id, { onDelete: 'cascade' }),
    startTime: timestamp('start_time', { withTimezone: true }).notNull(),
    endTime: timestamp('end_time', { withTimezone: true }).notNull(),
    status: bookingStatusEnum('status').notNull().default('confirmed'),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// Notifications table
export const notifications = pgTable('notifications', {
    id: uuid('id').primaryKey().defaultRandom(),
    bookingId: uuid('booking_id').notNull().references(() => bookings.id, { onDelete: 'cascade' }),
    type: notificationTypeEnum('type').notNull(),
    scheduledFor: timestamp('scheduled_for', { withTimezone: true }).notNull(),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    status: notificationStatusEnum('status').notNull().default('pending'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
    bookings: many(bookings),
    sentInvitations: many(invitations),
}));

export const invitationsRelations = relations(invitations, ({ one }) => ({
    invitedByUser: one(users, {
        fields: [invitations.invitedBy],
        references: [users.id],
    }),
}));

export const chargingBaysRelations = relations(chargingBays, ({ many }) => ({
    operatingHours: many(operatingHours),
    bookings: many(bookings),
}));

export const operatingHoursRelations = relations(operatingHours, ({ one }) => ({
    chargingBay: one(chargingBays, {
        fields: [operatingHours.chargingBayId],
        references: [chargingBays.id],
    }),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
    user: one(users, {
        fields: [bookings.userId],
        references: [users.id],
    }),
    chargingBay: one(chargingBays, {
        fields: [bookings.chargingBayId],
        references: [chargingBays.id],
    }),
    notifications: many(notifications),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
    booking: one(bookings, {
        fields: [notifications.bookingId],
        references: [bookings.id],
    }),
}));

// Types
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Invitation = typeof invitations.$inferSelect;
export type NewInvitation = typeof invitations.$inferInsert;
export type ChargingBay = typeof chargingBays.$inferSelect;
export type NewChargingBay = typeof chargingBays.$inferInsert;
export type OperatingHour = typeof operatingHours.$inferSelect;
export type NewOperatingHour = typeof operatingHours.$inferInsert;
export type Booking = typeof bookings.$inferSelect;
export type NewBooking = typeof bookings.$inferInsert;
export type Notification = typeof notifications.$inferSelect;
export type NewNotification = typeof notifications.$inferInsert;
