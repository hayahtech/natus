import { ReactNode } from 'react';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';

type Variant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'violet';

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  sublabel?: string;
  change?: { value: number; isPositive: boolean };
  bottom?: ReactNode;
  variant?: Variant;
  className?: string;
  animationDelay?: string;
}

const CARD_CLASS: Record<Variant, string> = {
  default: 'neon-card',
  success: 'neon-card-emerald',
  warning: 'neon-card-amber',
  danger:  'neon-card-rose',
  info:    'neon-card',
  violet:  'neon-card-violet',
};

const ICON_CLASS: Record<Variant, string> = {
  default: 'icon-container-primary',
  success: 'icon-container-emerald',
  warning: 'icon-container-amber',
  danger:  'icon-container-rose',
  info:    'icon-container-primary',
  violet:  'icon-container-violet',
};

const CHANGE_CLASS: Record<string, string> = {
  positive: 'text-emerald-600 dark:text-emerald-400',
  negative: 'text-rose-600 dark:text-rose-400',
};

export function StatCard({
  icon: Icon,
  label,
  value,
  sublabel,
  change,
  bottom,
  variant = 'default',
  className,
  animationDelay,
}: StatCardProps) {
  return (
    <div
      className={cn(
        CARD_CLASS[variant],
        'p-6 rounded-xl animate-fade-in-up',
        className
      )}
      style={animationDelay ? { animationDelay } : undefined}
    >
      {/* Ícone + label */}
      <div className="flex items-center justify-between mb-4">
        <div className={cn(
          ICON_CLASS[variant],
          'w-10 h-10 rounded-xl flex items-center justify-center shrink-0'
        )}>
          <Icon className="w-5 h-5" />
        </div>

        {change && (
          <div className={cn(
            'flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full',
            change.isPositive ? 'badge-success' : 'badge-danger'
          )}>
            {change.isPositive
              ? <TrendingUp className="w-3 h-3" />
              : <TrendingDown className="w-3 h-3" />
            }
            {Math.abs(change.value).toFixed(1)}%
          </div>
        )}
      </div>

      {/* Label */}
      <p className="text-sm font-medium text-muted-foreground mb-1 uppercase tracking-wide" style={{ fontSize: '0.72rem', letterSpacing: '0.07em' }}>
        {label}
      </p>

      {/* Valor */}
      <div className="font-mono-numbers text-number-lg font-bold text-foreground leading-tight mb-1">
        {value}
      </div>

      {sublabel && (
        <p className="text-xs text-muted-foreground mt-0.5">{sublabel}</p>
      )}

      {bottom && (
        <div className="mt-4 pt-3 border-t border-border/50">
          {bottom}
        </div>
      )}
    </div>
  );
}
