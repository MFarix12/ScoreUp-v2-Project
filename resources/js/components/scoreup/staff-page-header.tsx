import type { ReactNode } from 'react';

export function StaffPageHeader({
    description,
    action,
}: {
    description: string;
    action?: ReactNode;
}) {
    return (
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="scoreup-type-description max-w-3xl text-muted-foreground">
                {description}
            </p>
            {action && <div className="shrink-0">{action}</div>}
        </div>
    );
}
