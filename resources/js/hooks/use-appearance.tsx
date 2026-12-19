import { useSyncExternalStore } from 'react';

export type ResolvedAppearance = 'light' | 'dark';
export type Appearance = ResolvedAppearance | 'system';

export type UseAppearanceReturn = {
    readonly appearance: Appearance;
    readonly resolvedAppearance: ResolvedAppearance;
    readonly updateAppearance: (mode: Appearance) => void;
};

const listeners = new Set<() => void>();
let currentAppearance: Appearance = 'light';

const prefersDark = (): boolean => {
    if (typeof window === 'undefined') {
        return false;
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

const setCookie = (name: string, value: string, days = 365): void => {
    if (typeof document === 'undefined') {
        return;
    }

    const maxAge = days * 24 * 60 * 60;
    document.cookie = `${name}=${value};path=/;max-age=${maxAge};SameSite=Lax`;
};

const getStoredAppearance = (): Appearance => {
    if (typeof window === 'undefined') return 'light';

    const cookie = document.cookie.match(/(?:^|;\s*)appearance=([^;]+)/)?.[1];
    let value: string | null | undefined = cookie;
    try {
        value = localStorage.getItem('appearance') ?? cookie;
    } catch {
        // The workspace can use its cookie if browser storage is unavailable.
    }
    return value === 'dark' || value === 'system' ? value : 'light';
};

const isDarkMode = (appearance: Appearance): boolean => {
    return appearance === 'dark' || (appearance === 'system' && prefersDark());
};

const applyTheme = (appearance: Appearance): void => {
    if (typeof document === 'undefined') {
        return;
    }

    const isDark =
        document.documentElement.dataset.scoreupSurface !== 'public' &&
        isDarkMode(appearance);

    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
};

const subscribe = (callback: () => void) => {
    listeners.add(callback);

    return () => listeners.delete(callback);
};

const notify = (): void => listeners.forEach((listener) => listener());

const mediaQuery = (): MediaQueryList | null => {
    if (typeof window === 'undefined') {
        return null;
    }

    return window.matchMedia('(prefers-color-scheme: dark)');
};

const handleSystemThemeChange = (): void => {
    applyTheme(currentAppearance);
    notify();
};

export function initializeTheme(): void {
    if (typeof window === 'undefined') return;

    setAppearanceSurface(
        document.documentElement.dataset.scoreupSurface === 'public'
            ? 'public'
            : 'workspace',
    );
    mediaQuery()?.addEventListener('change', handleSystemThemeChange);
}

export function setAppearanceSurface(surface: 'public' | 'workspace') {
    document.documentElement.dataset.scoreupSurface = surface;
    const next =
        surface === 'workspace' ? getStoredAppearance() : currentAppearance;
    const changed = next !== currentAppearance;
    currentAppearance = next;
    applyTheme(currentAppearance);
    if (changed) notify();
}

export function useAppearance(): UseAppearanceReturn {
    const appearance: Appearance = useSyncExternalStore(
        subscribe,
        () => currentAppearance,
        () => 'light',
    );

    const resolvedAppearance = useSyncExternalStore<ResolvedAppearance>(
        subscribe,
        () => (isDarkMode(currentAppearance) ? 'dark' : 'light'),
        () => 'light',
    );

    const updateAppearance = (mode: Appearance): void => {
        currentAppearance = mode;

        try {
            localStorage.setItem('appearance', mode);
        } catch {
            // The cookie below also persists the workspace preference.
        }
        setCookie('appearance', mode);

        applyTheme(mode);
        notify();
    };

    return { appearance, resolvedAppearance, updateAppearance } as const;
}
