import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { bayApi } from '@/api/endpoints';
import {
    Card,
    CardHeader,
    CardTitle,
    CardContent,
    Button,
    Input,
    Label,
    Badge,
    Loading,
    Modal,
    ModalHeader,
    ModalTitle,
    ModalContent,
    ModalFooter,
    Alert,
    AlertDescription,
} from '@/components/ui';
import { useToast } from '@/components/ui';
import { Plus, Edit, Trash2, Car, MapPin, Power, PowerOff } from 'lucide-react';
import type { ChargingBay, OperatingHours } from '@/types';

const baySchema = z.object({
    name: z.string().min(1, 'Name is required'),
    location: z.string().min(1, 'Location is required'),
    description: z.string().optional(),
});

type BayFormData = z.infer<typeof baySchema>;

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;
const DAY_LABELS: Record<string, string> = {
    monday: 'Monday',
    tuesday: 'Tuesday',
    wednesday: 'Wednesday',
    thursday: 'Thursday',
    friday: 'Friday',
    saturday: 'Saturday',
    sunday: 'Sunday',
};

export function ManageBaysPage() {
    const { success, error: showError } = useToast();
    const queryClient = useQueryClient();

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingBay, setEditingBay] = useState<ChargingBay | null>(null);
    const [hoursModalBay, setHoursModalBay] = useState<ChargingBay | null>(null);

    const { data: bays = [], isLoading } = useQuery({
        queryKey: ['bays'],
        queryFn: bayApi.getAll,
    });

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<BayFormData>({
        resolver: zodResolver(baySchema),
    });

    const createMutation = useMutation({
        mutationFn: bayApi.create,
        onSuccess: () => {
            success('Bay created', 'The charging bay has been created successfully.');
            queryClient.invalidateQueries({ queryKey: ['bays'] });
            closeModal();
        },
        onError: (err: Error) => showError('Failed to create', err.message),
    });

    const updateMutation = useMutation({
        mutationFn: ({ id, data }: { id: string; data: Partial<BayFormData & { isActive: boolean }> }) =>
            bayApi.update(id, data),
        onSuccess: () => {
            success('Bay updated', 'The charging bay has been updated successfully.');
            queryClient.invalidateQueries({ queryKey: ['bays'] });
            closeModal();
        },
        onError: (err: Error) => showError('Failed to update', err.message),
    });

    const deleteMutation = useMutation({
        mutationFn: bayApi.delete,
        onSuccess: () => {
            success('Bay deleted', 'The charging bay has been deleted successfully.');
            queryClient.invalidateQueries({ queryKey: ['bays'] });
        },
        onError: (err: Error) => showError('Failed to delete', err.message),
    });

    const openCreateModal = () => {
        setEditingBay(null);
        reset({ name: '', location: '', description: '' });
        setIsModalOpen(true);
    };

    const openEditModal = (bay: ChargingBay) => {
        setEditingBay(bay);
        reset({
            name: bay.name,
            location: bay.location,
            description: bay.description || '',
        });
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingBay(null);
        reset();
    };

    const onSubmit = (data: BayFormData) => {
        if (editingBay) {
            updateMutation.mutate({ id: editingBay.id, data });
        } else {
            createMutation.mutate(data);
        }
    };

    const toggleBayStatus = (bay: ChargingBay) => {
        updateMutation.mutate({
            id: bay.id,
            data: { isActive: !bay.isActive },
        });
    };

    if (isLoading) {
        return <Loading text="Loading charging bays..." className="py-12" />;
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Manage Charging Bays</h1>
                    <p className="text-muted-foreground">
                        Add, edit, and manage EV charging bays
                    </p>
                </div>
                <Button onClick={openCreateModal}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Bay
                </Button>
            </div>

            {bays.length === 0 ? (
                <Card>
                    <CardContent className="py-12 text-center">
                        <Car className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
                        <p className="text-muted-foreground mb-4">No charging bays configured</p>
                        <Button onClick={openCreateModal}>
                            <Plus className="h-4 w-4 mr-2" />
                            Add Your First Bay
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {bays.map((bay: ChargingBay) => (
                        <Card key={bay.id}>
                            <CardHeader className="pb-2">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <CardTitle className="text-lg flex items-center gap-2">
                                            <Car className="h-5 w-5" />
                                            {bay.name}
                                        </CardTitle>
                                    </div>
                                    <Badge variant={bay.isActive ? 'success' : 'secondary'}>
                                        {bay.isActive ? 'Active' : 'Inactive'}
                                    </Badge>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <MapPin className="h-4 w-4" />
                                    {bay.location}
                                </div>

                                {bay.description && (
                                    <p className="text-sm text-muted-foreground">{bay.description}</p>
                                )}

                                <div className="flex flex-wrap gap-2 pt-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => openEditModal(bay)}
                                    >
                                        <Edit className="h-4 w-4 mr-1" />
                                        Edit
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setHoursModalBay(bay)}
                                    >
                                        Hours
                                    </Button>
                                    <Button
                                        variant={bay.isActive ? 'secondary' : 'default'}
                                        size="sm"
                                        onClick={() => toggleBayStatus(bay)}
                                    >
                                        {bay.isActive ? (
                                            <>
                                                <PowerOff className="h-4 w-4 mr-1" />
                                                Disable
                                            </>
                                        ) : (
                                            <>
                                                <Power className="h-4 w-4 mr-1" />
                                                Enable
                                            </>
                                        )}
                                    </Button>
                                    <Button
                                        variant="destructive"
                                        size="sm"
                                        onClick={() => {
                                            if (confirm('Are you sure you want to delete this bay?')) {
                                                deleteMutation.mutate(bay.id);
                                            }
                                        }}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            {/* Create/Edit Bay Modal */}
            <Modal open={isModalOpen} onClose={closeModal}>
                <ModalHeader onClose={closeModal}>
                    <ModalTitle>{editingBay ? 'Edit Charging Bay' : 'Add Charging Bay'}</ModalTitle>
                </ModalHeader>
                <form onSubmit={handleSubmit(onSubmit)}>
                    <ModalContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="name" required>Bay Name</Label>
                            <Input
                                id="name"
                                placeholder="e.g., Bay A1"
                                error={!!errors.name}
                                {...register('name')}
                            />
                            {errors.name && (
                                <p className="text-sm text-destructive">{errors.name.message}</p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="location" required>Location</Label>
                            <Input
                                id="location"
                                placeholder="e.g., Ground Floor Car Park"
                                error={!!errors.location}
                                {...register('location')}
                            />
                            {errors.location && (
                                <p className="text-sm text-destructive">{errors.location.message}</p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="description">Description (Optional)</Label>
                            <Input
                                id="description"
                                placeholder="Additional details about the bay"
                                {...register('description')}
                            />
                        </div>
                    </ModalContent>
                    <ModalFooter>
                        <Button variant="outline" type="button" onClick={closeModal}>
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={createMutation.isPending || updateMutation.isPending}
                        >
                            {createMutation.isPending || updateMutation.isPending
                                ? 'Saving...'
                                : editingBay
                                    ? 'Update Bay'
                                    : 'Create Bay'}
                        </Button>
                    </ModalFooter>
                </form>
            </Modal>

            {/* Operating Hours Modal */}
            <OperatingHoursModal
                bay={hoursModalBay}
                onClose={() => setHoursModalBay(null)}
            />
        </div>
    );
}

interface OperatingHoursModalProps {
    bay: ChargingBay | null;
    onClose: () => void;
}

function OperatingHoursModal({ bay, onClose }: OperatingHoursModalProps) {
    const { success, error: showError } = useToast();
    const queryClient = useQueryClient();

    const { data: hours = [] } = useQuery<OperatingHours[]>({
        queryKey: ['bays', bay?.id, 'hours'],
        queryFn: async () => {
            if (!bay) return [];
            return bayApi.getOperatingHours(bay.id);
        },
        enabled: !!bay,
    });

    const updateHoursMutation = useMutation({
        mutationFn: ({ dayOfWeek, data }: { dayOfWeek: string; data: { openTime: string; closeTime: string; isClosed: boolean } }) =>
            bay ? bayApi.updateOperatingHours(bay.id, dayOfWeek, data) : Promise.reject(),
        onSuccess: () => {
            success('Hours updated');
            queryClient.invalidateQueries({ queryKey: ['bays', bay?.id, 'hours'] });
        },
        onError: (err: Error) => showError('Failed to update', err.message),
    });

    const getHoursForDay = (day: string): OperatingHours | undefined => {
        return hours.find((h: OperatingHours) => h.dayOfWeek === day);
    };

    const handleToggleClosed = (day: string, currentHours?: OperatingHours) => {
        updateHoursMutation.mutate({
            dayOfWeek: day,
            data: {
                openTime: currentHours?.openTime || '08:00',
                closeTime: currentHours?.closeTime || '18:00',
                isClosed: !currentHours?.isClosed,
            },
        });
    };

    if (!bay) return null;

    return (
        <Modal open={!!bay} onClose={onClose} className="max-w-lg">
            <ModalHeader onClose={onClose}>
                <ModalTitle>Operating Hours - {bay.name}</ModalTitle>
            </ModalHeader>
            <ModalContent>
                <div className="space-y-3">
                    {DAYS.map((day) => {
                        const dayHours = getHoursForDay(day);
                        return (
                            <div
                                key={day}
                                className="flex items-center justify-between py-2 border-b last:border-0"
                            >
                                <span className="font-medium">{DAY_LABELS[day]}</span>
                                <div className="flex items-center gap-2">
                                    {dayHours?.isClosed ? (
                                        <Badge variant="secondary">Closed</Badge>
                                    ) : (
                                        <span className="text-sm">
                                            {dayHours?.openTime || '08:00'} - {dayHours?.closeTime || '18:00'}
                                        </span>
                                    )}
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleToggleClosed(day, dayHours)}
                                    >
                                        {dayHours?.isClosed ? 'Open' : 'Close'}
                                    </Button>
                                </div>
                            </div>
                        );
                    })}
                </div>
                <Alert variant="info" className="mt-4">
                    <AlertDescription>
                        Default hours are 08:00 - 18:00. Use the API to set custom hours.
                    </AlertDescription>
                </Alert>
            </ModalContent>
            <ModalFooter>
                <Button onClick={onClose}>Done</Button>
            </ModalFooter>
        </Modal>
    );
}
