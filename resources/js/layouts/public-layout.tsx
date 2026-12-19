import { usePage } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { PublicHeader } from '@/components/scoreup/public-header';
import { PublicFooter } from '@/components/scoreup/public-footer';
import '@fontsource-variable/raleway/wght.css';
import '../../css/scoreup-public.css';
import '../../css/scoreup-competition.css';

export default function PublicLayout({ children }: { children: ReactNode }) {
    const main = useRef<HTMLElement>(null);
    const { url } = usePage();

    useEffect(() => {
        const root = main.current;
        if (!root) return;

        const reducedMotion = window.matchMedia(
            '(prefers-reduced-motion: reduce)',
        );
        const finePointer = window.matchMedia(
            '(hover: hover) and (pointer: fine)',
        );
        const selector = '[data-public-reveal], [data-public-card]';
        const targets = [...root.querySelectorAll<HTMLElement>(selector)];

        const observer =
            typeof IntersectionObserver === 'function'
                ? new IntersectionObserver(
                      (entries) => {
                          for (const { target, isIntersecting } of entries) {
                              if (!isIntersecting) continue;
                              const element = target as HTMLElement;
                              element.dataset.revealState = 'visible';
                              observer?.unobserve(element);
                          }
                      },
                      { threshold: 0.04 },
                  )
                : null;

        if (observer && !reducedMotion.matches) {
            const viewportHeight = window.innerHeight;
            for (const target of targets) {
                // Leave above-the-fold content immediately readable, including on slow connections.
                if (
                    !target.hasAttribute('data-public-animate-on-enter') &&
                    target.getBoundingClientRect().top < viewportHeight
                )
                    continue;
                target.dataset.revealState = 'pending';
                observer.observe(target);
            }
        }

        function revealFocused(event: FocusEvent) {
            if (!(event.target instanceof Element)) return;
            let element = event.target.closest<HTMLElement>(selector);
            while (element && root?.contains(element)) {
                if (element.dataset.revealState === 'pending') {
                    delete element.dataset.revealState;
                    observer?.unobserve(element);
                }
                element =
                    element.parentElement?.closest<HTMLElement>(selector) ??
                    null;
            }
        }

        function updateMotionPreference() {
            if (!reducedMotion.matches) return;
            observer?.disconnect();
            for (const target of targets) delete target.dataset.revealState;
        }

        let frame = 0;
        let cursor: { card: HTMLElement; x: number; y: number } | undefined;
        function moveGlow(event: PointerEvent) {
            if (
                !finePointer.matches ||
                reducedMotion.matches ||
                event.pointerType !== 'mouse' ||
                !(event.target instanceof Element)
            )
                return;
            const card =
                event.target.closest<HTMLElement>('[data-public-glow]');
            if (!card) return;

            cursor = { card, x: event.clientX, y: event.clientY };
            if (frame) return;
            frame = requestAnimationFrame(() => {
                frame = 0;
                if (!cursor) return;
                const { card, x, y } = cursor;
                const rect = card.getBoundingClientRect();
                card.style.setProperty('--glow-x', x - rect.left + 'px');
                card.style.setProperty('--glow-y', y - rect.top + 'px');
            });
        }

        root.addEventListener('pointermove', moveGlow, { passive: true });
        root.addEventListener('focusin', revealFocused);
        reducedMotion.addEventListener('change', updateMotionPreference);
        return () => {
            observer?.disconnect();
            cancelAnimationFrame(frame);
            for (const target of targets) delete target.dataset.revealState;
            root.removeEventListener('pointermove', moveGlow);
            root.removeEventListener('focusin', revealFocused);
            reducedMotion.removeEventListener('change', updateMotionPreference);
        };
    }, [url, children]);

    return (
        <div className="scoreup-public flex min-h-screen flex-col">
            <a href="#main-content" className="scoreup-skip-link">
                Skip to content
            </a>
            <PublicHeader />
            <main
                id="main-content"
                ref={main}
                tabIndex={-1}
                className="min-w-0 flex-1"
            >
                {children}
            </main>
            <PublicFooter />
        </div>
    );
}
