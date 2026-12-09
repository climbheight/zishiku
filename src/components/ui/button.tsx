import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '@/lib/utils';

type Variant = 'ghost' | 'solid' | 'outline';
type Size = 'sm' | 'md';

export type ButtonProps = React.ComponentProps<'button'> & {
  asChild?: boolean;
  variant?: Variant;
  size?: Size;
};

const variants: Record<Variant, string> = {
  ghost: 'bg-transparent text-[var(--tx2)] hover:bg-[var(--sf)]',
  solid: 'bg-[var(--ac)] text-white hover:bg-[var(--ac2)]',
  outline: 'border border-[var(--line2)] text-[var(--tx)] hover:bg-[var(--sf)]',
};

const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-[12px] gap-1.5',
  md: 'h-9 px-4 text-[13px] gap-2',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'ghost', size = 'md', asChild = false, ...props },
  ref,
) {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      ref={ref}
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap rounded-full transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ac)] disabled:opacity-50',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
});
