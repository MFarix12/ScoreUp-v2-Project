import type { ReactNode } from 'react';
import { StaffCard } from './staff-card';

export function StaffPanel({
    title,
    description,
    children,
    action,
}: {
    title?: string;
    description?: string;
    children: ReactNode;
    action?: ReactNode;
}) {
    return (
        <StaffCard>
            {(title || description || action) && (
                <div className="flex flex-col justify-between gap-4 border-b px-5 py-4 sm:flex-row sm:items-center sm:px-6">
                    <div>
                        {title && (
                            <h2 className="scoreup-type-card-title">{title}</h2>
                        )}

                        {description && (
                            <p className="scoreup-type-description mt-1 text-muted-foreground">
                                {description}
                            </p>
                        )}
                    </div>

                    {action && <div className="shrink-0">{action}</div>}
                </div>
            )}

            <div className="p-4 sm:p-5">{children}</div>
        </StaffCard>
    );
}
