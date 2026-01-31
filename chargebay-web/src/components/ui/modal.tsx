import * as React from 'react';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';

interface ModalProps {
    open: boolean;
    onClose: () => void;
    children: React.ReactNode;
    className?: string;
}

function Modal({ open, onClose, children, className }: ModalProps) {
    React.useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };

        if (open) {
            document.addEventListener('keydown', handleEscape);
            document.body.style.overflow = 'hidden';
        }

        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = 'unset';
        };
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-black/50 backdrop-blur-sm"
                onClick={onClose}
                aria-hidden="true"
            />
            {/* Modal content */}
            <div
                className={cn(
                    'relative z-50 w-full max-w-lg rounded-lg border bg-background p-6 shadow-lg',
                    className
                )}
                role="dialog"
                aria-modal="true"
            >
                {children}
            </div>
        </div>
    );
}

interface ModalHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
    onClose?: () => void;
}

function ModalHeader({ className, children, onClose, ...props }: ModalHeaderProps) {
    return (
        <div
            className={cn('flex items-center justify-between space-y-1.5 pb-4', className)}
            {...props}
        >
            <div>{children}</div>
            {onClose && (
                <button
                    onClick={onClose}
                    className="rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                    <X className="h-4 w-4" />
                    <span className="sr-only">Close</span>
                </button>
            )}
        </div>
    );
}

function ModalTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
    return (
        <h2
            className={cn('text-lg font-semibold leading-none tracking-tight', className)}
            {...props}
        />
    );
}

function ModalDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
    return <p className={cn('text-sm text-muted-foreground', className)} {...props} />;
}

function ModalContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
    return <div className={cn('py-4', className)} {...props} />;
}

function ModalFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
    return (
        <div
            className={cn('flex flex-col-reverse gap-2 pt-4 sm:flex-row sm:justify-end', className)}
            {...props}
        />
    );
}

export { Modal, ModalHeader, ModalTitle, ModalDescription, ModalContent, ModalFooter };
