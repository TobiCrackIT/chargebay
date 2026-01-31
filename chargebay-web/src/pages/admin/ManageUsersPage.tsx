import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { format, parseISO } from 'date-fns';
import { userApi } from '@/api/endpoints';
import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
    CardContent,
    Button,
    Input,
    Label,
    Badge,
    Loading,
    Modal,
    ModalHeader,
    ModalTitle,
    ModalDescription,
    ModalContent,
    ModalFooter,
    Select,
    Alert,
    AlertDescription,
} from '@/components/ui';
import { useToast } from '@/components/ui';
import { Mail, UserPlus, Shield, User as UserIcon, Trash2 } from 'lucide-react';
import type { User, Invitation } from '@/types';

const inviteSchema = z.object({
    email: z.string().email('Please enter a valid email address'),
    role: z.enum(['user', 'admin']),
});

type InviteFormData = z.infer<typeof inviteSchema>;

export function ManageUsersPage() {
    const { success, error: showError } = useToast();
    const queryClient = useQueryClient();

    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

    const { data: users = [], isLoading: isLoadingUsers } = useQuery({
        queryKey: ['users'],
        queryFn: userApi.getAll,
    });

    const { data: invitations = [], isLoading: isLoadingInvitations } = useQuery({
        queryKey: ['invitations'],
        queryFn: userApi.getInvitations,
    });

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<InviteFormData>({
        resolver: zodResolver(inviteSchema),
        defaultValues: { role: 'user' },
    });

    const inviteMutation = useMutation({
        mutationFn: userApi.invite,
        onSuccess: () => {
            success('Invitation sent', 'An invitation email has been sent.');
            queryClient.invalidateQueries({ queryKey: ['invitations'] });
            setIsInviteModalOpen(false);
            reset();
        },
        onError: (err: Error) => showError('Failed to invite', err.message),
    });

    const updateRoleMutation = useMutation({
        mutationFn: ({ id, role }: { id: string; role: 'user' | 'admin' }) =>
            userApi.updateRole(id, role),
        onSuccess: () => {
            success('Role updated');
            queryClient.invalidateQueries({ queryKey: ['users'] });
        },
        onError: (err: Error) => showError('Failed to update role', err.message),
    });

    const revokeInvitationMutation = useMutation({
        mutationFn: userApi.revokeInvitation,
        onSuccess: () => {
            success('Invitation revoked');
            queryClient.invalidateQueries({ queryKey: ['invitations'] });
        },
        onError: (err: Error) => showError('Failed to revoke', err.message),
    });

    const onSubmit = (data: InviteFormData) => {
        inviteMutation.mutate(data);
    };

    const pendingInvitations = invitations.filter(
        (inv: Invitation) => inv.status === 'pending'
    );

    if (isLoadingUsers || isLoadingInvitations) {
        return <Loading text="Loading users..." className="py-12" />;
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Manage Users</h1>
                    <p className="text-muted-foreground">
                        Invite new users and manage roles
                    </p>
                </div>
                <Button onClick={() => setIsInviteModalOpen(true)}>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Invite User
                </Button>
            </div>

            {/* Stats */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="rounded-full bg-primary/10 p-3">
                                <UserIcon className="h-6 w-6 text-primary" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold">{users.length}</p>
                                <p className="text-sm text-muted-foreground">Total Users</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="rounded-full bg-yellow-100 p-3">
                                <Mail className="h-6 w-6 text-yellow-600" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold">{pendingInvitations.length}</p>
                                <p className="text-sm text-muted-foreground">Pending Invitations</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="rounded-full bg-purple-100 p-3">
                                <Shield className="h-6 w-6 text-purple-600" />
                            </div>
                            <div>
                                <p className="text-2xl font-bold">
                                    {users.filter((u: User) => u.role === 'admin').length}
                                </p>
                                <p className="text-sm text-muted-foreground">Admins</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Users List */}
            <Card>
                <CardHeader>
                    <CardTitle>All Users</CardTitle>
                    <CardDescription>
                        Manage user accounts and permissions
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {users.length === 0 ? (
                        <p className="text-center text-muted-foreground py-8">
                            No users registered yet
                        </p>
                    ) : (
                        <div className="divide-y">
                            {users.map((user: User) => (
                                <div
                                    key={user.id}
                                    className="flex items-center justify-between py-4"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                                            <UserIcon className="h-5 w-5" />
                                        </div>
                                        <div>
                                            <p className="font-medium">{user.name}</p>
                                            <p className="text-sm text-muted-foreground">{user.email}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <Select
                                            value={user.role}
                                            onChange={(e) =>
                                                updateRoleMutation.mutate({
                                                    id: user.id,
                                                    role: e.target.value as 'user' | 'admin',
                                                })
                                            }
                                            className="w-28"
                                        >
                                            <option value="user">User</option>
                                            <option value="admin">Admin</option>
                                        </Select>
                                        <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                                            {user.role}
                                        </Badge>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Pending Invitations */}
            {pendingInvitations.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle>Pending Invitations</CardTitle>
                        <CardDescription>
                            Invitations that haven't been accepted yet
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="divide-y">
                            {pendingInvitations.map((invitation: Invitation) => (
                                <div
                                    key={invitation.id}
                                    className="flex items-center justify-between py-4"
                                >
                                    <div>
                                        <p className="font-medium">{invitation.email}</p>
                                        <p className="text-sm text-muted-foreground">
                                            Invited as {invitation.role} •{' '}
                                            Expires {format(parseISO(invitation.expiresAt), 'MMM d, yyyy')}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Badge variant="warning">Pending</Badge>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => {
                                                if (confirm('Revoke this invitation?')) {
                                                    revokeInvitationMutation.mutate(invitation.id);
                                                }
                                            }}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Invite Modal */}
            <Modal open={isInviteModalOpen} onClose={() => setIsInviteModalOpen(false)}>
                <ModalHeader onClose={() => setIsInviteModalOpen(false)}>
                    <ModalTitle>Invite New User</ModalTitle>
                    <ModalDescription>
                        Send an invitation email to a new user
                    </ModalDescription>
                </ModalHeader>
                <form onSubmit={handleSubmit(onSubmit)}>
                    <ModalContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="email" required>Email Address</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="colleague@company.com"
                                error={!!errors.email}
                                {...register('email')}
                            />
                            {errors.email && (
                                <p className="text-sm text-destructive">{errors.email.message}</p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="role" required>Role</Label>
                            <Select id="role" {...register('role')}>
                                <option value="user">User - Can book charging slots</option>
                                <option value="admin">Admin - Full access to manage system</option>
                            </Select>
                        </div>

                        <Alert variant="info">
                            <AlertDescription>
                                The user will receive an email with a link to complete their registration.
                                The invitation expires in 7 days.
                            </AlertDescription>
                        </Alert>
                    </ModalContent>
                    <ModalFooter>
                        <Button
                            variant="outline"
                            type="button"
                            onClick={() => setIsInviteModalOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={inviteMutation.isPending}>
                            <Mail className="h-4 w-4 mr-2" />
                            {inviteMutation.isPending ? 'Sending...' : 'Send Invitation'}
                        </Button>
                    </ModalFooter>
                </form>
            </Modal>
        </div>
    );
}
