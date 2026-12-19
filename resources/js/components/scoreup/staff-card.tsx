import type { ComponentProps, PointerEvent } from 'react';
import { cn } from '@/lib/utils';

export function moveStaffCardGlow(event: PointerEvent<HTMLElement>) {
    if (
        event.pointerType !== 'mouse' ||
        !window.matchMedia(
            '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
        ).matches
    )
        return;

    const card = (event.target as HTMLElement).closest<HTMLElement>(
        '.scoreup-staff-card',
    );
    if (!card) return;
    const bounds = card.getBoundingClientRect();
    card.style.setProperty(
        '--glow-x',
        ((event.clientX - bounds.left) / bounds.width) * 100 + '%',
    );
    card.style.setProperty(
        '--glow-y',
        ((event.clientY - bounds.top) / bounds.height) * 100 + '%',
    );
}

export function StaffCard({ className, ...props }: ComponentProps<'section'>) {
    return (
        <section {...props} className={cn('scoreup-staff-card', className)} />
    );
}
