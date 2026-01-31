import { format, parseISO } from 'date-fns';
import {
    Modal,
    ModalHeader,
    ModalTitle,
    ModalDescription,
    ModalContent,
    ModalFooter,
    Button,
    Select,
    Loading,
    Badge,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import type { ChargingBay, TimeSlot, AvailabilityResponse } from '@/types';
import { Clock, Zap, Check } from 'lucide-react';

interface BookingModalProps {
    open: boolean;
    onClose: () => void;
    selectedDate: Date | null;
    bays: ChargingBay[];
    selectedBayId: string | null;
    onBayChange: (bayId: string) => void;
    availability: AvailabilityResponse | null | undefined;
    isLoadingAvailability: boolean;
    selectedSlots: TimeSlot[];
    onSlotToggle: (slot: TimeSlot) => void;
    onConfirm: () => void;
    isConfirming: boolean;
}

export function BookingModal({
    open,
    onClose,
    selectedDate,
    bays,
    selectedBayId,
    onBayChange,
    availability,
    isLoadingAvailability,
    selectedSlots,
    onSlotToggle,
    onConfirm,
    isConfirming,
}: BookingModalProps) {
    const formatSlotTime = (slot: TimeSlot) => {
        const start = parseISO(slot.startTime);
        const end = parseISO(slot.endTime);
        return `${format(start, 'HH:mm')} - ${format(end, 'HH:mm')}`;
    };

    const isSlotSelected = (slot: TimeSlot) => {
        return selectedSlots.some((s) => s.startTime === slot.startTime);
    };

    const getSlotVariant = (slot: TimeSlot) => {
        if (!slot.isAvailable) return 'unavailable';
        if (isSlotSelected(slot)) return 'selected';
        return 'available';
    };

    const totalHours = selectedSlots.length;

    return (
        <Modal open={open} onClose={onClose} className="max-w-2xl">
            <ModalHeader onClose={onClose}>
                <ModalTitle>Book a Charging Slot</ModalTitle>
                <ModalDescription>
                    {selectedDate
                        ? `Select time slots for ${format(selectedDate, 'EEEE, MMMM d, yyyy')}`
                        : 'Select a date to see available slots'}
                </ModalDescription>
            </ModalHeader>

            <ModalContent className="space-y-6">
                {/* Bay Selection */}
                <div className="space-y-2">
                    <label className="text-sm font-medium">Charging Bay</label>
                    <Select
                        value={selectedBayId || ''}
                        onChange={(e) => onBayChange(e.target.value)}
                    >
                        <option value="" disabled>
                            Select a charging bay
                        </option>
                        {bays.map((bay) => (
                            <option key={bay.id} value={bay.id}>
                                {bay.name} - {bay.location}
                            </option>
                        ))}
                    </Select>
                </div>

                {/* Availability Status */}
                {availability && (
                    <div className="flex items-center gap-4 text-sm">
                        <div className="flex items-center gap-2">
                            <Badge variant="success">Available: {availability.availableCount}</Badge>
                        </div>
                        <div className="flex items-center gap-2">
                            <Badge variant="secondary">Booked: {availability.bookedCount}</Badge>
                        </div>
                    </div>
                )}

                {/* Time Slots Grid */}
                <div className="space-y-2">
                    <label className="text-sm font-medium">Available Time Slots</label>
                    <p className="text-xs text-muted-foreground">
                        Select up to 4 consecutive hours. Click to select/deselect.
                    </p>

                    {isLoadingAvailability ? (
                        <Loading text="Loading availability..." className="py-8" />
                    ) : !selectedBayId ? (
                        <div className="py-8 text-center text-muted-foreground">
                            <Zap className="mx-auto h-8 w-8 mb-2 opacity-50" />
                            <p>Please select a charging bay first</p>
                        </div>
                    ) : availability?.slots.length === 0 ? (
                        <div className="py-8 text-center text-muted-foreground">
                            <Clock className="mx-auto h-8 w-8 mb-2 opacity-50" />
                            <p>No slots available for this day</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                            {availability?.slots.map((slot) => {
                                const variant = getSlotVariant(slot);
                                return (
                                    <button
                                        key={slot.startTime}
                                        onClick={() => onSlotToggle(slot)}
                                        disabled={!slot.isAvailable}
                                        className={cn(
                                            'relative flex items-center justify-center rounded-lg border p-3 text-sm font-medium transition-all',
                                            variant === 'unavailable' &&
                                            'cursor-not-allowed bg-muted text-muted-foreground opacity-50',
                                            variant === 'available' &&
                                            'hover:border-primary hover:bg-primary/5 cursor-pointer',
                                            variant === 'selected' &&
                                            'border-primary bg-primary text-primary-foreground'
                                        )}
                                    >
                                        {formatSlotTime(slot)}
                                        {variant === 'selected' && (
                                            <Check className="absolute right-1 top-1 h-3 w-3" />
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Selected Summary */}
                {selectedSlots.length > 0 && (
                    <div className="rounded-lg bg-primary/5 border border-primary/20 p-4">
                        <h4 className="font-medium mb-2">Selected Slots</h4>
                        <div className="flex flex-wrap gap-2">
                            {selectedSlots.map((slot) => (
                                <Badge key={slot.startTime} variant="default">
                                    {formatSlotTime(slot)}
                                </Badge>
                            ))}
                        </div>
                        <p className="mt-2 text-sm text-muted-foreground">
                            Total duration: {totalHours} hour{totalHours > 1 ? 's' : ''}
                        </p>
                    </div>
                )}
            </ModalContent>

            <ModalFooter>
                <Button variant="outline" onClick={onClose} disabled={isConfirming}>
                    Cancel
                </Button>
                <Button
                    onClick={onConfirm}
                    disabled={selectedSlots.length === 0 || isConfirming}
                >
                    {isConfirming ? 'Booking...' : `Confirm Booking (${totalHours}h)`}
                </Button>
            </ModalFooter>
        </Modal>
    );
}
