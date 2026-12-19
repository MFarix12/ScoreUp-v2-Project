import type { HTMLAttributes } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';

const options = [
    { value: 'light', icon: Sun, label: 'Light', fullLabel: 'Light Mode' },
    { value: 'dark', icon: Moon, label: 'Dark', fullLabel: 'Dark Mode' },
    {
        value: 'system',
        icon: Monitor,
        label: 'System',
        fullLabel: 'System Default',
    },
] as const;

export default function AppearanceTabs({
    className,
    compact = false,
    iconOnly = false,
    ...props
}: HTMLAttributes<HTMLDivElement> & { compact?: boolean; iconOnly?: boolean }) {
    const { appearance, resolvedAppearance, updateAppearance } =
        useAppearance();
    const selected = compact ? resolvedAppearance : appearance;

    return (
        <div
            {...props}
            className={cn('scoreup-appearance', className)}
            data-compact={compact}
            data-icon-only={iconOnly}
            role="group"
            aria-label="Color appearance"
        >
            {(compact ? options.slice(0, 2) : options).map(
                ({ value, icon: Icon, label, fullLabel }) => (
                    <button
                        key={value}
                        type="button"
                        aria-label={fullLabel}
                        aria-pressed={selected === value}
                        title={iconOnly ? fullLabel : undefined}
                        onClick={() => updateAppearance(value)}
                    >
                        <Icon aria-hidden="true" />
                        {!iconOnly && (
                            <span>{compact ? label : fullLabel}</span>
                        )}
                    </button>
                ),
            )}
        </div>
    );
}
