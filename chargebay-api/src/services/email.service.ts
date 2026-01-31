import { Resend } from 'resend';
import { env } from '../config/env.js';

const resend = new Resend(env.RESEND_API_KEY);

const FROM_EMAIL = 'ChargeBay <noreply@chargebay.app>';

export const sendInvitationEmail = async (
    email: string,
    inviterName: string,
    token: string,
    role: 'admin' | 'user'
) => {
    const signupUrl = `${env.FRONTEND_URL}/register?token=${token}`;
    const roleText = role === 'admin' ? 'an administrator' : 'a user';

    try {
        await resend.emails.send({
            from: FROM_EMAIL,
            to: email,
            subject: "You've been invited to ChargeBay",
            text: `Hi,

${inviterName} has invited you to join ChargeBay as ${roleText}.

ChargeBay is a workplace EV charging slot booking system. You'll be able to book charging slots for your electric vehicle.

Click the link below to create your account:
${signupUrl}

This invitation expires in 7 days.

If you didn't expect this invitation, you can safely ignore this email.

Best regards,
The ChargeBay Team`,
        });

        console.log(`📧 Invitation email sent to ${email}`);
        return true;
    } catch (error) {
        console.error('Failed to send invitation email:', error);
        throw error;
    }
};

export const sendBookingConfirmationEmail = async (
    email: string,
    name: string,
    bayName: string,
    startTime: string,
    endTime: string
) => {
    try {
        await resend.emails.send({
            from: FROM_EMAIL,
            to: email,
            subject: 'Booking Confirmed - ChargeBay',
            text: `Hi ${name},

Your charging slot has been confirmed!

Details:
- Charging Bay: ${bayName}
- Start Time: ${startTime}
- End Time: ${endTime}

You'll receive a reminder 30 minutes before your slot starts.

To cancel your booking, please log in to ChargeBay. Cancellations must be made at least 1 hour before the start time.

Best regards,
The ChargeBay Team`,
        });

        console.log(`📧 Booking confirmation email sent to ${email}`);
        return true;
    } catch (error) {
        console.error('Failed to send booking confirmation email:', error);
        throw error;
    }
};

export const sendReminderEmail = async (
    email: string,
    name: string,
    bayName: string,
    type: 'start' | 'end',
    time: string
) => {
    const subject =
        type === 'start'
            ? 'Your charging slot starts in 30 minutes'
            : 'Your charging slot ends in 15 minutes';

    const message =
        type === 'start'
            ? `Your charging slot at ${bayName} starts at ${time}. Please ensure your vehicle is ready.`
            : `Your charging slot at ${bayName} ends at ${time}. Please move your vehicle to allow the next user to charge.`;

    try {
        await resend.emails.send({
            from: FROM_EMAIL,
            to: email,
            subject: `${subject} - ChargeBay`,
            text: `Hi ${name},

${message}

Best regards,
The ChargeBay Team`,
        });

        console.log(`📧 Reminder email (${type}) sent to ${email}`);
        return true;
    } catch (error) {
        console.error('Failed to send reminder email:', error);
        throw error;
    }
};

export const sendCancellationEmail = async (
    email: string,
    name: string,
    bayName: string,
    startTime: string
) => {
    try {
        await resend.emails.send({
            from: FROM_EMAIL,
            to: email,
            subject: 'Booking Cancelled - ChargeBay',
            text: `Hi ${name},

Your charging slot has been cancelled.

Details:
- Charging Bay: ${bayName}
- Original Start Time: ${startTime}

You can book a new slot anytime through ChargeBay.

Best regards,
The ChargeBay Team`,
        });

        console.log(`📧 Cancellation email sent to ${email}`);
        return true;
    } catch (error) {
        console.error('Failed to send cancellation email:', error);
        throw error;
    }
};
