import type { ReactNode } from 'react';
import { Slider, Switch } from './ui';

export function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return <Switch checked={checked} onChange={onChange} label={label} />;
}

export function SettingRow({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] px-3 py-2.5">
      <div className="min-w-0">
        <div className="text-xs font-medium text-[var(--foreground)]">
          {title}
        </div>
        {subtitle && (
          <div className="truncate text-[11px] text-[var(--muted-foreground)]">
            {subtitle}
          </div>
        )}
      </div>
      {right}
    </div>
  );
}

export function SliderField({
  label,
  valueLabel,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  valueLabel: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] px-3 py-2.5">
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="font-medium text-[var(--foreground)]">{label}</span>
        <span className="tabular-nums text-[11px] text-[var(--muted-foreground)]">
          {valueLabel}
        </span>
      </div>
      <Slider
        ariaLabel={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={onChange}
      />
    </div>
  );
}
