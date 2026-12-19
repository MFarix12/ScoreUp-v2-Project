import type { ReactNode } from 'react';
import { StaffCard } from './staff-card';

export function StaffStatCard({
    label,
    value,
    description,
    icon,
}: {
    label: string;
    value: number | string;
    description?: string;
    icon?: ReactNode;
}) {
    return (
        <StaffCard className="scoreup-dashboard-stat p-4 sm:p-5">
            <div className="flex min-w-0 items-start justify-between gap-3">
                <div>
                    <p className="scoreup-type-stat-label uppercase text-muted-foreground">
                        {label}
                    </p>

                    <p className="scoreup-type-stat mt-2">{value}</p>

                    {description && (
                        <p className="scoreup-type-description mt-1 text-muted-foreground">
                            {description}
                        </p>
                    )}
                </div>

                {icon && (
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                        {icon}
                    </div>
                )}
            </div>
        </StaffCard>
    );
}
