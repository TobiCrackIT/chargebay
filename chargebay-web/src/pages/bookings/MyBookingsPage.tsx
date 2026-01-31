import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format, parseISO, isPast, differenceInHours } from 'date-fns';
import { bookingApi } from '@/api/endpoints';
import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
    CardContent,
    Button,
    Badge,
    Loading,
    Alert,
    AlertDescription,
} from '@/components/ui';
import { useToast } from '@/components/ui';
import { useSocket } from '@/hooks/useSocket';
import { Calendar, Clock, MapPin, X, Zap } from 'lucide-react';
import type { Booking } from '@/types';

const statusColors: Record<string, 'default' | 'success' | 'destructive' | 'warning'> = {
    confirmed: 'success',
    cancelled: 'destructive',
    completed: 'secondary' as 'default',
};

export function MyBookingsPage() {
    const { success, error: showError } = useToast();
    const queryClient = useQueryClient();

    // Connect to real-time updates
    useSocket();

    const { data: bookings = [], isLoading, error } = useQuery({
        queryKey: ['bookings', 'mine'],
        queryFn: bookingApi.getMyBookings,
    });

    const cancelMutation = useMutation({
        mutationFn: bookingApi.cancel,
        onSuccess: () => {
            success('Booking cancelled', 'Your booking has been cancelled successfully.');
            queryClient.invalidateQueries({ queryKey: ['bookings'] });
        },
        onError: (err: Error) => {
            showError('Failed to cancel', err.message);
        },
    });

    const canCancel = (booking: Booking) => {
        if (booking.status !== 'confirmed') return false;
        const startTime = parseISO(booking.startTime);
        const hoursUntilStart = differenceInHours(startTime, new Date());
        return hoursUntilStart >= 1;
    };

    const upcomingBookings = bookings.filter(
        (b: Booking) => b.status === 'confirmed' && !isPast(parseISO(b.startTime))
    );

    const pastBookings = bookings.filter(
        (b: Booking) => b.status !== 'confirmed' || isPast(parseISO(b.startTime))
    );

    if (isLoading) {
        return <Loading text="Loading your bookings..." className="py-12" />;
    }

    if (error) {
        return (
            <Alert variant="destructive">
                <AlertDescription>
                    Failed to load bookings. Please try again later.
                </AlertDescription>
            </Alert>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">My Bookings</h1>
                <p className="text-muted-foreground">
                    View and manage your charging slot bookings
                </p>
            </div>

            {/* Upcoming Bookings */}
            <section className="space-y-4">
                <h2 className="text-xl font-semibold">Upcoming Bookings</h2>

                {upcomingBookings.length === 0 ? (
                    <Card>
                        <CardContent className="py-8 text-center">
                            <Zap className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
                            <p className="text-muted-foreground">No upcoming bookings</p>
                            <a href="/dashboard">
                                <Button variant="outline" className="mt-4">
                                    Book a Slot
                                </Button>
                            </a>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                        {upcomingBookings.map((booking: Booking) => (
                            <Card key={booking.id}>
                                <CardHeader className="pb-2">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <CardTitle className="text-lg">
                                                {booking.bay?.name || 'Charging Bay'}
                                            </CardTitle>
                                            <CardDescription className="flex items-center gap-1 mt-1">
                                                <MapPin className="h-3 w-3" />
                                                {booking.bay?.location || 'Location TBD'}
                                            </CardDescription>
                                        </div>
                                        <Badge variant={statusColors[booking.status] || 'default'}>
                                            {booking.status}
                                        </Badge>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <div className="flex items-center gap-2 text-sm">
                                        <Calendar className="h-4 w-4 text-muted-foreground" />
                                        <span>
                                            {format(parseISO(booking.startTime), 'EEEE, MMMM d, yyyy')}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm">
                                        <Clock className="h-4 w-4 text-muted-foreground" />
                                        <span>
                                            {format(parseISO(booking.startTime), 'HH:mm')} -{' '}
                                            {format(parseISO(booking.endTime), 'HH:mm')}
                                        </span>
                                    </div>

                                    {canCancel(booking) && (
                                        <Button
                                            variant="destructive"
                                            size="sm"
                                            className="w-full mt-2"
                                            onClick={() => cancelMutation.mutate(booking.id)}
                                            disabled={cancelMutation.isPending}
                                        >
                                            <X className="h-4 w-4 mr-2" />
                                            {cancelMutation.isPending ? 'Cancelling...' : 'Cancel Booking'}
                                        </Button>
                                    )}

                                    {!canCancel(booking) && booking.status === 'confirmed' && (
                                        <p className="text-xs text-muted-foreground text-center">
                                            Cancellation not available (less than 1 hour before start)
                                        </p>
                                    )}
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </section>

            {/* Past Bookings */}
            {pastBookings.length > 0 && (
                <section className="space-y-4">
                    <h2 className="text-xl font-semibold">Past Bookings</h2>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {pastBookings.map((booking: Booking) => (
                            <Card key={booking.id} className="opacity-75">
                                <CardHeader className="pb-2">
                                    <div className="flex items-start justify-between">
                                        <CardTitle className="text-base">
                                            {booking.bay?.name || 'Charging Bay'}
                                        </CardTitle>
                                        <Badge variant={statusColors[booking.status] || 'default'}>
                                            {booking.status}
                                        </Badge>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-sm text-muted-foreground space-y-1">
                                        <div className="flex items-center gap-2">
                                            <Calendar className="h-3 w-3" />
                                            {format(parseISO(booking.startTime), 'MMM d, yyyy')}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Clock className="h-3 w-3" />
                                            {format(parseISO(booking.startTime), 'HH:mm')} -{' '}
                                            {format(parseISO(booking.endTime), 'HH:mm')}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
