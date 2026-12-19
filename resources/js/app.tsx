import { createInertiaApp, usePage } from '@inertiajs/react';
import { useLayoutEffect } from 'react';
import type { ReactNode } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme, setAppearanceSurface } from '@/hooks/use-appearance';
import ScoreUpStaffLayout from '@/layouts/scoreup-staff-layout';
import PublicLayout from '@/layouts/public-layout';
import AuthLayout from '@/layouts/auth-layout';

const appName = import.meta.env.VITE_APP_NAME || 'ScoreUp';

function isPublicPage(name: string) {
    return name === 'welcome' || name.startsWith('public/');
}

function PageAppearance({ children }: { children: ReactNode }) {
    const { component } = usePage();
    const publicPage = isPublicPage(component);

    useLayoutEffect(() => {
        setAppearanceSurface(publicPage ? 'public' : 'workspace');
    }, [publicPage]);

    return children;
}

initializeTheme();

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name) => {
        switch (true) {
            case isPublicPage(name):
                return [PageAppearance, PublicLayout];
            case name === 'auth/login':
                return PageAppearance;
            case name === 'auth/confirm-password':
                return [PageAppearance, ScoreUpStaffLayout];
            case name.startsWith('auth/'):
                return [PageAppearance, AuthLayout];
            default:
                return [PageAppearance, ScoreUpStaffLayout];
        }
    },
    strictMode: true,
    withApp(app) {
        return (
            <TooltipProvider delayDuration={0}>
                {app}
                <Toaster />
            </TooltipProvider>
        );
    },
    progress: {
        color: '#E30613',
    },
});
