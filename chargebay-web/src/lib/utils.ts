import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezone);

export const UK_TIMEZONE = 'Europe/London';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date, format = 'DD MMM YYYY') {
    return dayjs(date).tz(UK_TIMEZONE).format(format);
}

export function formatTime(date: string | Date) {
    return dayjs(date).tz(UK_TIMEZONE).format('HH:mm');
}

export function formatDateTime(date: string | Date) {
    return dayjs(date).tz(UK_TIMEZONE).format('ddd, D MMM YYYY [at] HH:mm');
}

export function isToday(date: string | Date) {
    return dayjs(date).tz(UK_TIMEZONE).isSame(dayjs().tz(UK_TIMEZONE), 'day');
}

export function isFuture(date: string | Date) {
    return dayjs(date).tz(UK_TIMEZONE).isAfter(dayjs().tz(UK_TIMEZONE));
}

export function canCancelBooking(startTime: string) {
    const start = dayjs(startTime).tz(UK_TIMEZONE);
    const now = dayjs().tz(UK_TIMEZONE);
    return start.diff(now, 'hour', true) >= 1;
}

export function getWeekDayName(dayOfWeek: number) {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[dayOfWeek];
}

export function getDaysInRange(start: Date, end: Date) {
    const days: Date[] = [];
    let current = dayjs(start);
    const endDay = dayjs(end);

    while (current.isBefore(endDay) || current.isSame(endDay, 'day')) {
        days.push(current.toDate());
        current = current.add(1, 'day');
    }

    return days;
}

export const TOKEN_KEY = 'chargebay_token';
export const USER_KEY = 'chargebay_user';

export function getStoredToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string) {
    localStorage.setItem(TOKEN_KEY, token);
}

export function removeStoredToken() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
}

export function getStoredUser(): import('@/types').User | null {
    const user = localStorage.getItem(USER_KEY);
    return user ? JSON.parse(user) : null;
}

export function setStoredUser(user: import('@/types').User) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
}
