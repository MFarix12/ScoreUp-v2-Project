import { Head, Link } from '@inertiajs/react';
import { Check, Palette } from 'lucide-react';
import AppearanceTabs from '@/components/appearance-tabs';
import { ScoreUpLogo } from '@/components/scoreup/scoreup-logo';
import { StaffPanel } from '@/components/scoreup/staff-panel';
import { Button } from '@/components/ui/button';
import { useAppearance } from '@/hooks/use-appearance';
import { edit as editAppearance } from '@/routes/appearance';
import { edit as editProfile } from '@/routes/profile';

export default function Appearance() {
    const { appearance, resolvedAppearance } = useAppearance();
    const theme = resolvedAppearance === 'dark' ? 'Dark' : 'Light';

    return (
        <>
            <Head title="Appearance" />

            <StaffPanel>
                <div className="space-y-5">
                    <div className="flex items-start gap-3">
                        <span className="scoreup-theme-icon">
                            <Palette aria-hidden="true" />
                        </span>
                        <div>
                            <h2>Workspace theme</h2>
                            <p className="mt-1 text-muted-foreground">
                                Changes apply immediately and are saved in this browser. The sidebar uses the same preference.
                            </p>
                        </div>
                    </div>
                    <AppearanceTabs className="scoreup-theme-options" />
                </div>
            </StaffPanel>

            <StaffPanel title="Theme preview">
                <div className="scoreup-theme-preview">
                    <ScoreUpLogo onLight className="w-28 p-1.5" />
                    <h3>Your ScoreUp workspace</h3>
                    <p className="text-muted-foreground">
                        Preview the surfaces, text, and red accents used in your workspace.
                    </p>
                    <Button asChild>
                        <Link href={editProfile()}>Open profile</Link>
                    </Button>
                </div>
                <p className="mt-4 flex items-center gap-2 text-muted-foreground" aria-live="polite">
                    <Check size={16} aria-hidden="true" />
                    {appearance === 'system' ? 'System default · ' : ''}
                    {theme} theme selected
                </p>
            </StaffPanel>
        </>
    );
}

Appearance.layout = {
    breadcrumbs: [
        {
            title: 'Appearance settings',
            href: editAppearance(),
        },
    ],
};
