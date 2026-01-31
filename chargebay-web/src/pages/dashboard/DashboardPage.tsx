import { useState, useMemo, useCallback } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format, addDays, parseISO, startOfDay } from 'date-fns';
import { toZonedTime } from 'date-fns-tz';
import { bookingApi, bayApi } from '@/api/endpoints';
import { useToast } from '@/components/ui';
import { useSocket } from '@/hooks/useSocket';
import { BookingModal } from '@/components/booking/BookingModal';
import type { TimeSlot, ChargingBay, Booking } from '@/types';

const UK_TIMEZONE = 'Europe/London';

export function DashboardPage() {
    const { success, error: showError } = useToast();
    const queryClient = useQueryClient();

    // Connect to real-time updates
    useSocket();

    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const [selectedBayId, setSelectedBayId] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedSlots, setSelectedSlots] = useState<TimeSlot[]>([]);

    // Fetch charging bays
    const { data: bays = [] } = useQuery({
        queryKey: ['bays'],
        queryFn: bayApi.getAll,
    });

    // Fetch user's bookings
    const { data: myBookings = [] } = useQuery({
        queryKey: ['bookings', 'mine'],
        queryFn: bookingApi.getMyBookings,
    });

    // Fetch availability for selected date
    const { data: availability, isLoading: isLoadingAvailability } = useQuery({
        queryKey: ['availability', selectedBayId, selectedDate?.toISOString()],
        queryFn: () => {
            if (!selectedBayId || !selectedDate) return null;
            return bookingApi.getAvailability(
                selectedBayId,
                format(selectedDate, 'yyyy-MM-dd')
            );
        },
        enabled: !!selectedBayId && !!selectedDate,
    });

    // Create booking mutation
    const createBookingMutation = useMutation({
        mutationFn: bookingApi.create,
        onSuccess: () => {
            success('Booking confirmed!', 'You will receive a reminder email before your slot.');
            queryClient.invalidateQueries({ queryKey: ['bookings'] });
            queryClient.invalidateQueries({ queryKey: ['availability'] });
            setIsModalOpen(false);
            setSelectedSlots([]);
        },
        onError: (err: Error) => {
            showError('Booking failed', err.message);
        },
    });

    // Convert bookings to calendar events
    const calendarEvents = useMemo(() => {
        return myBookings.map((booking: Booking) => ({
            id: booking.id,
            title: `${booking.bay?.name || 'Charging'} - ${booking.status}`,
            start: parseISO(booking.startTime),
            end: parseISO(booking.endTime),
            backgroundColor: booking.status === 'confirmed' ? '#10b981' :
                booking.status === 'cancelled' ? '#ef4444' : '#6b7280',
            borderColor: 'transparent',
            extendedProps: { booking },
        }));
    }, [myBookings]);

    // Handle date click on calendar
    const handleDateClick = useCallback((info: { date: Date }) => {
        const clickedDate = startOfDay(info.date);
        const today = startOfDay(toZonedTime(new Date(), UK_TIMEZONE));
        const maxDate = addDays(today, 7);

        // Check if date is within booking window
        if (clickedDate < today || clickedDate > maxDate) {
            showError('Invalid date', 'You can only book up to 7 days in advance.');
            return;
        }

        setSelectedDate(clickedDate);
        setIsModalOpen(true);
    }, [showError]);

    // Handle slot selection
    const handleSlotToggle = (slot: TimeSlot) => {
        if (!slot.isAvailable) return;

        setSelectedSlots((prev) => {
            const isSelected = prev.some((s) => s.startTime === slot.startTime);

            if (isSelected) {
                return prev.filter((s) => s.startTime !== slot.startTime);
            }

            // Check consecutive slots limit (max 4)
            if (prev.length >= 4) {
                showError('Maximum slots', 'You can only book up to 4 consecutive hours.');
                return prev;
            }

            // Validate consecutive selection
            const newSelection = [...prev, slot].sort(
                (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
            );

            // Check if slots are consecutive
            for (let i = 1; i < newSelection.length; i++) {
                const prevEnd = new Date(newSelection[i - 1].endTime).getTime();
                const currStart = new Date(newSelection[i].startTime).getTime();
                if (prevEnd !== currStart) {
                    showError('Non-consecutive slots', 'Please select consecutive time slots.');
                    return prev;
                }
            }

            return newSelection;
        });
    };

    // Handle booking confirmation
    const handleConfirmBooking = () => {
        if (!selectedBayId || selectedSlots.length === 0) return;

        const startTime = selectedSlots[0].startTime;
        const endTime = selectedSlots[selectedSlots.length - 1].endTime;

        createBookingMutation.mutate({
            bayId: selectedBayId,
            startTime,
            endTime,
        });
    };

    // Get the first active bay as default
    const activeBays = bays.filter((bay: ChargingBay) => bay.isActive);
    const defaultBayId = activeBays[0]?.id;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
                <p className="text-muted-foreground">
                    Click on a date to book a charging slot
                </p>
            </div>

            {/* Stats */}
            <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-lg border bg-card p-4">
                    <p className="text-sm text-muted-foreground">Bookings This Week</p>
                    <p className="text-2xl font-bold">
                        {myBookings.filter((b: Booking) => b.status === 'confirmed').length} / 3
                    </p>
                </div>
                <div className="rounded-lg border bg-card p-4">
                    <p className="text-sm text-muted-foreground">Available Bays</p>
                    <p className="text-2xl font-bold">{activeBays.length}</p>
                </div>
                <div className="rounded-lg border bg-card p-4">
                    <p className="text-sm text-muted-foreground">Upcoming</p>
                    <p className="text-2xl font-bold">
                        {myBookings.filter((b: Booking) =>
                            b.status === 'confirmed' && new Date(b.startTime) > new Date()
                        ).length}
                    </p>
                </div>
            </div>

            {/* Calendar */}
            <div className="rounded-lg border bg-card p-4">
                <FullCalendar
                    plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
                    initialView="dayGridMonth"
                    headerToolbar={{
                        left: 'prev,next today',
                        center: 'title',
                        right: 'dayGridMonth,timeGridWeek',
                    }}
                    events={calendarEvents}
                    dateClick={handleDateClick}
                    validRange={{
                        start: new Date(),
                        end: addDays(new Date(), 8),
                    }}
                    height="auto"
                    eventTimeFormat={{
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: false,
                    }}
                />
            </div>

            {/* Booking Modal */}
            <BookingModal
                open={isModalOpen}
                onClose={() => {
                    setIsModalOpen(false);
                    setSelectedSlots([]);
                    setSelectedBayId(null);
                }}
                selectedDate={selectedDate}
                bays={activeBays}
                selectedBayId={selectedBayId || defaultBayId || null}
                onBayChange={setSelectedBayId}
                availability={availability}
                isLoadingAvailability={isLoadingAvailability}
                selectedSlots={selectedSlots}
                onSlotToggle={handleSlotToggle}
                onConfirm={handleConfirmBooking}
                isConfirming={createBookingMutation.isPending}
            />
        </div>
    );
}
