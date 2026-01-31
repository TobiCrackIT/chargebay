import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { authApi } from '@/api/endpoints';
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
    Alert,
    AlertDescription,
    Loading,
} from '@/components/ui';

const registerSchema = z
    .object({
        name: z.string().min(2, 'Name must be at least 2 characters'),
        password: z.string().min(8, 'Password must be at least 8 characters'),
        confirmPassword: z.string(),
    })
    .refine((data) => data.password === data.confirmPassword, {
        message: "Passwords don't match",
        path: ['confirmPassword'],
    });

type RegisterFormData = z.infer<typeof registerSchema>;

export function RegisterPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token');

    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isValidatingToken, setIsValidatingToken] = useState(true);
    const [invitationEmail, setInvitationEmail] = useState<string | null>(null);
    const [tokenError, setTokenError] = useState<string | null>(null);

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<RegisterFormData>({
        resolver: zodResolver(registerSchema),
    });

    // Validate invitation token on mount
    useEffect(() => {
        async function validateToken() {
            if (!token) {
                setTokenError('No invitation token provided. Please use the link from your invitation email.');
                setIsValidatingToken(false);
                return;
            }

            try {
                const response = await authApi.validateInvitation(token);
                setInvitationEmail(response.email);
            } catch (err) {
                if (err instanceof Error) {
                    setTokenError(err.message);
                } else {
                    setTokenError('Invalid or expired invitation token.');
                }
            } finally {
                setIsValidatingToken(false);
            }
        }

        validateToken();
    }, [token]);

    const onSubmit = async (data: RegisterFormData) => {
        if (!token) return;

        setError(null);
        setIsLoading(true);

        try {
            await authApi.register({
                name: data.name,
                password: data.password,
                token,
            });

            // Redirect to login with success message
            navigate('/login?registered=true');
        } catch (err) {
            if (err instanceof Error) {
                setError(err.message);
            } else {
                setError('An unexpected error occurred. Please try again.');
            }
        } finally {
            setIsLoading(false);
        }
    };

    if (isValidatingToken) {
        return (
            <Card>
                <CardContent className="py-12">
                    <Loading text="Validating invitation..." />
                </CardContent>
            </Card>
        );
    }

    if (tokenError) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="text-2xl">Invalid Invitation</CardTitle>
                </CardHeader>
                <CardContent>
                    <Alert variant="destructive">
                        <AlertDescription>{tokenError}</AlertDescription>
                    </Alert>
                </CardContent>
                <CardFooter>
                    <Link to="/login" className="w-full">
                        <Button variant="outline" className="w-full">
                            Go to Login
                        </Button>
                    </Link>
                </CardFooter>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader className="space-y-1">
                <CardTitle className="text-2xl">Create your account</CardTitle>
                <CardDescription>
                    Complete your registration for{' '}
                    <span className="font-medium text-foreground">{invitationEmail}</span>
                </CardDescription>
            </CardHeader>
            <form onSubmit={handleSubmit(onSubmit)}>
                <CardContent className="space-y-4">
                    {error && (
                        <Alert variant="destructive">
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input
                            id="email"
                            type="email"
                            value={invitationEmail || ''}
                            disabled
                            className="bg-muted"
                        />
                        <p className="text-xs text-muted-foreground">
                            Email is set from your invitation
                        </p>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="name" required>
                            Full Name
                        </Label>
                        <Input
                            id="name"
                            type="text"
                            placeholder="John Doe"
                            autoComplete="name"
                            error={!!errors.name}
                            {...register('name')}
                        />
                        {errors.name && (
                            <p className="text-sm text-destructive">{errors.name.message}</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="password" required>
                            Password
                        </Label>
                        <Input
                            id="password"
                            type="password"
                            placeholder="••••••••"
                            autoComplete="new-password"
                            error={!!errors.password}
                            {...register('password')}
                        />
                        {errors.password && (
                            <p className="text-sm text-destructive">{errors.password.message}</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="confirmPassword" required>
                            Confirm Password
                        </Label>
                        <Input
                            id="confirmPassword"
                            type="password"
                            placeholder="••••••••"
                            autoComplete="new-password"
                            error={!!errors.confirmPassword}
                            {...register('confirmPassword')}
                        />
                        {errors.confirmPassword && (
                            <p className="text-sm text-destructive">
                                {errors.confirmPassword.message}
                            </p>
                        )}
                    </div>
                </CardContent>
                <CardFooter className="flex flex-col gap-4">
                    <Button type="submit" className="w-full" disabled={isLoading}>
                        {isLoading ? 'Creating account...' : 'Create account'}
                    </Button>
                    <p className="text-sm text-muted-foreground text-center">
                        Already have an account?{' '}
                        <Link to="/login" className="text-primary hover:underline font-medium">
                            Sign in
                        </Link>
                    </p>
                </CardFooter>
            </form>
        </Card>
    );
}
