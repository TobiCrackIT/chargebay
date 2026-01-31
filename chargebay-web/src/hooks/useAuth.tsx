import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import type { User } from '@/types';
import { authApi } from '@/api';
import {
    getStoredToken,
    setStoredToken,
    removeStoredToken,
    getStoredUser,
    setStoredUser,
} from '@/lib/utils';

interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    isAdmin: boolean;
    login: (email: string, password: string) => Promise<void>;
    logout: () => void;
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(getStoredUser());
    const [isLoading, setIsLoading] = useState(true);
    const navigate = useNavigate();

    const refreshUser = useCallback(async () => {
        const token = getStoredToken();
        if (token) {
            try {
                const response = await authApi.getMe();
                if (response) {
                    setUser(response);
                    setStoredUser(response);
                }
            } catch {
                // Silently fail refresh
            }
        }
    }, []);

    useEffect(() => {
        const token = getStoredToken();
        if (token) {
            authApi
                .getMe()
                .then((response) => {
                    if (response) {
                        setUser(response);
                        setStoredUser(response);
                    } else {
                        removeStoredToken();
                        setUser(null);
                    }
                })
                .catch(() => {
                    removeStoredToken();
                    setUser(null);
                })
                .finally(() => setIsLoading(false));
        } else {
            setIsLoading(false);
        }
    }, []);

    const login = async (email: string, password: string) => {
        const response = await authApi.login({ email, password });
        if (response) {
            setStoredToken(response.token);
            setStoredUser(response.user);
            setUser(response.user);
        } else {
            throw new Error('Login failed');
        }
    };

    const logout = () => {
        removeStoredToken();
        setUser(null);
        navigate('/login');
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                isLoading,
                isAuthenticated: !!user,
                isAdmin: user?.role === 'admin',
                login,
                logout,
                refreshUser,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
