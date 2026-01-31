import * as React from 'react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';
import { cva, type VariantProps } from 'class-variance-authority';

const spinnerVariants = cva('animate-spin text-muted-foreground', {
    variants: {
        size: {
            sm: 'h-4 w-4',
            default: 'h-6 w-6',
            lg: 'h-8 w-8',
            xl: 'h-12 w-12',
        },
    },
    defaultVariants: {
        size: 'default',
    },
});

export interface SpinnerProps
    extends React.HTMLAttributes<SVGSVGElement>,
    VariantProps<typeof spinnerVariants> { }

function Spinner({ className, size, ...props }: SpinnerProps) {
    return (
        <Loader2
            className={cn(spinnerVariants({ size }), className)}
            {...props}
        />
    );
}

interface LoadingProps extends VariantProps<typeof spinnerVariants> {
    text?: string;
    className?: string;
}

function Loading({ text, size, className }: LoadingProps) {
    return (
        <div className={cn('flex flex-col items-center justify-center gap-2', className)}>
            <Spinner size={size} />
            {text && <p className="text-sm text-muted-foreground">{text}</p>}
        </div>
    );
}

function FullPageLoading({ text = 'Loading...' }: { text?: string }) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
            <Loading size="xl" text={text} />
        </div>
    );
}

export { Spinner, Loading, FullPageLoading };
