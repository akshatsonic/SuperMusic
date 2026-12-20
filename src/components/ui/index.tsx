import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
} from 'react';
import { cn } from '../../lib/utils';

type ButtonVariant =
  | 'default'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'destructive';
type ButtonSize = 'default' | 'sm' | 'xs' | 'icon';

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  default:
    'bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 shadow-xs',
  secondary:
    'bg-[var(--secondary)] text-[var(--secondary-foreground)] border border-[var(--border)] hover:bg-[var(--secondary-hover)]',
  outline:
    'bg-transparent text-[var(--foreground)] border border-[var(--border)] hover:bg-[var(--muted)]',
  ghost:
    'bg-transparent text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]',
  destructive:
    'bg-transparent text-[var(--destructive-fg)] border border-[var(--destructive-border)] hover:bg-[var(--destructive-bg)]',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  default: 'h-9 px-4 text-xs font-medium rounded-[var(--radius)]',
  sm: 'h-8 px-3 text-xs font-medium rounded-[var(--radius-sm)]',
  xs: 'h-7 px-2.5 text-[11px] font-medium rounded-[var(--radius-sm)]',
  icon: 'h-7 w-7 rounded-[var(--radius-sm)] p-0',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  className,
  variant = 'secondary',
  size = 'sm',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap transition-[background-color,border-color,color,opacity] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--background)] disabled:pointer-events-none disabled:opacity-45',
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className
      )}
      {...props}
    />
  );
}

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  subtle?: boolean;
}

export function Card({ className, subtle = false, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-lg)] border border-[var(--border)]',
        subtle ? 'bg-[var(--card-subtle)]' : 'bg-[var(--card)]',
        className
      )}
      {...props}
    />
  );
}

type BadgeVariant = 'default' | 'secondary' | 'outline';

export function Badge({
  className,
  variant = 'secondary',
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  const styles: Record<BadgeVariant, string> = {
    default: 'bg-[var(--accent-soft)] text-[var(--foreground)] border border-[var(--accent-border)]',
    secondary: 'bg-[var(--muted)] text-[var(--muted-foreground)] border border-transparent',
    outline: 'bg-transparent text-[var(--muted-foreground)] border border-[var(--border)]',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium leading-none tracking-tight',
        styles[variant],
        className
      )}
      {...props}
    />
  );
}

export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'flex h-8 w-full rounded-[var(--radius-sm)] border border-[var(--input)] bg-[var(--background)] px-2.5 text-xs text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] transition-colors focus-visible:border-[var(--ring)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  );
}

export function Separator({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      role="separator"
      className={cn('h-px w-full bg-[var(--border)]', className)}
      {...props}
    />
  );
}

export function Switch({
  checked,
  onChange,
  label,
  className,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--background)]',
        checked ? 'bg-[var(--primary)]' : 'bg-[var(--switch-off)]',
        className
      )}
    >
      <span
        className={cn(
          'pointer-events-none block h-3.5 w-3.5 rounded-full shadow-xs transition-transform duration-150',
          checked
            ? 'translate-x-[18px] bg-[var(--primary-foreground)]'
            : 'translate-x-[2px] bg-[var(--foreground)] opacity-85'
        )}
      />
    </button>
  );
}

export function Slider({
  min,
  max,
  step,
  value,
  onChange,
  className,
  vertical = false,
  ariaLabel,
}: {
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
  className?: string;
  vertical?: boolean;
  ariaLabel?: string;
}) {
  return (
    <input
      type="range"
      aria-label={ariaLabel}
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className={cn(
        'sm-shadcn-range cursor-pointer accent-[var(--primary)]',
        vertical ? 'h-20 w-3.5' : 'h-1.5 w-full',
        className
      )}
      style={
        vertical
          ? { writingMode: 'vertical-lr', direction: 'rtl' }
          : undefined
      }
    />
  );
}

export function Kbd({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <kbd
      className={cn(
        'inline-flex h-5 items-center rounded border border-[var(--border)] bg-[var(--muted)] px-1.5 font-sans text-[10px] font-medium text-[var(--muted-foreground)]',
        className
      )}
    >
      {children}
    </kbd>
  );
}

export function SectionLabel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'mb-1.5 text-[10.5px] font-semibold tracking-[0.04em] text-[var(--muted-foreground)] uppercase',
        className
      )}
    >
      {children}
    </div>
  );
}
