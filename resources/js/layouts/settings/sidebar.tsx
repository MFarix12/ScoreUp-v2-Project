import { Link, usePage } from '@inertiajs/react';
import { Palette, Shield, UserRound } from 'lucide-react';
import { StaffAvatar } from '@/components/scoreup/staff-avatar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { edit as editAppearance } from '@/routes/appearance';
import { edit as editProfile } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import SettingsFooter from './footer';

const settingsLinks = [
    { label: 'Profile', href: editProfile(), icon: UserRound },
    { label: 'Security', href: editSecurity(), icon: Shield },
    { label: 'Appearance', href: editAppearance(), icon: Palette },
];

export default function SettingsSidebar() {
    const { user } = usePage().props.auth;
    const { isCurrentOrParentUrl } = useCurrentUrl();

    return (
        <aside
            className="scoreup-settings-side"
            aria-labelledby="scoreup-settings-label"
        >
            <div className="scoreup-settings-body">
                <h2 id="scoreup-settings-label" className="scoreup-settings-heading">
                    Settings
                </h2>
                <div className="scoreup-settings-user">
                    <StaffAvatar user={user} className="scoreup-settings-avatar" />
                    <div className="min-w-0">
                        <strong className="block">{user.name}</strong>
                        <span className="scoreup-type-description mt-0.5 block text-muted-foreground">
                            {user.email}
                        </span>
                    </div>
                </div>
                <p id="scoreup-settings-group" className="scoreup-settings-group">
                    Settings
                </p>
                <nav
                    className="scoreup-settings-nav"
                    aria-labelledby="scoreup-settings-group"
                >
                    {settingsLinks.map(({ label, href, icon: Icon }) => (
                        <Link
                            key={label}
                            href={href}
                            aria-current={
                                isCurrentOrParentUrl(href) ? 'page' : undefined
                            }
                            className="scoreup-settings-link"
                        >
                            <Icon aria-hidden="true" />
                            {label}
                        </Link>
                    ))}
                </nav>
            </div>
            <SettingsFooter />
        </aside>
    );
}
