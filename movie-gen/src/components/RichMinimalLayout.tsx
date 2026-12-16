import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

export const RM_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  rightSlot,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  rightSlot?: ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-5 border-b border-[var(--rm-hairline)] pb-7 md:flex-row md:items-end">
      <div className="space-y-2.5">
        <div className="flex items-center gap-2.5">
          <span className="h-[1px] w-6 bg-[var(--rm-accent)]" aria-hidden="true" />
          <span className="text-[10px] font-medium uppercase tracking-[0.28em] text-[var(--rm-accent)]">
            {eyebrow}
          </span>
        </div>
        <h2 className="font-editorial text-3xl font-normal tracking-[-0.015em] text-[var(--rm-ink)] sm:text-5xl">
          {title}
        </h2>
        {subtitle && (
          <p className="max-w-xl text-sm leading-relaxed text-[var(--rm-ink-muted)]">
            {subtitle}
          </p>
        )}
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
  );
}

export function RichMinimalCard({
  children,
  className = '',
  elevated = false,
}: {
  children: ReactNode;
  className?: string;
  elevated?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: RM_EASE }}
      className={`rm-card rounded-[12px] p-6 sm:p-8 ${
        elevated ? 'ring-1 ring-[var(--rm-accent)]/15' : ''
      } ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function MetricPill({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="inline-flex items-baseline gap-2 rounded-full border border-[var(--rm-hairline)] bg-[var(--rm-surface)] px-3.5 py-1.5 text-xs">
      <span className="uppercase tracking-[0.18em] text-[10px] text-[var(--rm-ink-muted)]">
        {label}
      </span>
      <span className="tabular-nums font-medium text-[var(--rm-accent)]">{value}</span>
    </div>
  );
}