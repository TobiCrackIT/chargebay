import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/hooks/useAuth';
import { userApi } from '@/api/endpoints';
import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
    CardContent,
    CardFooter,
    Button,
    Input,
    Label,
} from '@/components/ui';
import { useToast } from '@/components/ui';
import { User, Lock, Mail, Shield } from 'lucide-react';

const profileSchema = z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
});

const passwordSchema = z
    .object({
        currentPassword: z.string().min(1, 'Current password is required'),
        newPassword: z.string().min(8, 'New password must be at least 8 characters'),
        confirmPassword: z.string(),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
        message: "Passwords don't match",
        path: ['confirmPassword'],
    });

type ProfileFormData = z.infer<typeof profileSchema>;
type PasswordFormData = z.infer<typeof passwordSchema>;

export function SettingsPage() {
    const { user, refreshUser } = useAuth();
    const { success, error: showError } = useToast();

    const profileForm = useForm<ProfileFormData>({
        resolver: zodResolver(profileSchema),
        defaultValues: { name: user?.name || '' },
    });

    const passwordForm = useForm<PasswordFormData>({
        resolver: zodResolver(passwordSchema),
    });

    const updateProfileMutation = useMutation({
        mutationFn: (data: ProfileFormData) => userApi.updateProfile(data),
        onSuccess: () => {
            success('Profile updated', 'Your profile has been updated successfully.');
            refreshUser();
        },
        onError: (err: Error) => showError('Update failed', err.message),
    });

    const updatePasswordMutation = useMutation({
        mutationFn: (data: PasswordFormData) =>
            userApi.updatePassword({
                currentPassword: data.currentPassword,
                newPassword: data.newPassword,
            }),
        onSuccess: () => {
            success('Password updated', 'Your password has been changed successfully.');
            passwordForm.reset();
        },
        onError: (err: Error) => showError('Update failed', err.message),
    });

    return (
        <div className="space-y-6 max-w-2xl">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
                <p className="text-muted-foreground">
                    Manage your account settings and preferences
                </p>
            </div>

            {/* Profile Section */}
            <Card>
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <User className="h-5 w-5" />
                        <CardTitle>Profile Information</CardTitle>
                    </div>
                    <CardDescription>
                        Update your personal information
                    </CardDescription>
                </CardHeader>
                <form onSubmit={profileForm.handleSubmit((data) => updateProfileMutation.mutate(data))}>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <div className="flex items-center gap-2">
                                <Mail className="h-4 w-4 text-muted-foreground" />
                                <Input
                                    id="email"
                                    value={user?.email || ''}
                                    disabled
                                    className="bg-muted"
                                />
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Email cannot be changed
                            </p>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="name" required>Full Name</Label>
                            <Input
                                id="name"
                                error={!!profileForm.formState.errors.name}
                                {...profileForm.register('name')}
                            />
                            {profileForm.formState.errors.name && (
                                <p className="text-sm text-destructive">
                                    {profileForm.formState.errors.name.message}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label>Role</Label>
                            <div className="flex items-center gap-2">
                                <Shield className="h-4 w-4 text-muted-foreground" />
                                <span className="capitalize">{user?.role}</span>
                            </div>
                        </div>
                    </CardContent>
                    <CardFooter>
                        <Button
                            type="submit"
                            disabled={updateProfileMutation.isPending}
                        >
                            {updateProfileMutation.isPending ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </CardFooter>
                </form>
            </Card>

            {/* Password Section */}
            <Card>
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <Lock className="h-5 w-5" />
                        <CardTitle>Change Password</CardTitle>
                    </div>
                    <CardDescription>
                        Update your password to keep your account secure
                    </CardDescription>
                </CardHeader>
                <form onSubmit={passwordForm.handleSubmit((data) => updatePasswordMutation.mutate(data))}>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="currentPassword" required>Current Password</Label>
                            <Input
                                id="currentPassword"
                                type="password"
                                error={!!passwordForm.formState.errors.currentPassword}
                                {...passwordForm.register('currentPassword')}
                            />
                            {passwordForm.formState.errors.currentPassword && (
                                <p className="text-sm text-destructive">
                                    {passwordForm.formState.errors.currentPassword.message}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="newPassword" required>New Password</Label>
                            <Input
                                id="newPassword"
                                type="password"
                                error={!!passwordForm.formState.errors.newPassword}
                                {...passwordForm.register('newPassword')}
                            />
                            {passwordForm.formState.errors.newPassword && (
                                <p className="text-sm text-destructive">
                                    {passwordForm.formState.errors.newPassword.message}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="confirmPassword" required>Confirm New Password</Label>
                            <Input
                                id="confirmPassword"
                                type="password"
                                error={!!passwordForm.formState.errors.confirmPassword}
                                {...passwordForm.register('confirmPassword')}
                            />
                            {passwordForm.formState.errors.confirmPassword && (
                                <p className="text-sm text-destructive">
                                    {passwordForm.formState.errors.confirmPassword.message}
                                </p>
                            )}
                        </div>
                    </CardContent>
                    <CardFooter>
                        <Button
                            type="submit"
                            disabled={updatePasswordMutation.isPending}
                        >
                            {updatePasswordMutation.isPending ? 'Updating...' : 'Update Password'}
                        </Button>
                    </CardFooter>
                </form>
            </Card>
        </div>
    );
}
