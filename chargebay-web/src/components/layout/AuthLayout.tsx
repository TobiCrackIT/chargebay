import { Outlet } from 'react-router-dom';
import { Zap } from 'lucide-react';

export function AuthLayout() {
    return (
        <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-primary/10 flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                {/* Logo */}
                <div className="flex items-center justify-center gap-2 mb-8">
                    <Zap className="h-10 w-10 text-primary" />
                    <span className="text-3xl font-bold">ChargeBay</span>
                </div>

                {/* Auth content */}
                <Outlet />

                {/* Footer */}
                <p className="mt-8 text-center text-sm text-muted-foreground">
                    Workplace EV Charging Made Simple
                </p>
            </div>
        </div>
    );
}
