import { usePage } from '@inertiajs/react';

export default function SettingsFooter() {
    const { lastLogin } = usePage().props.auth;

    return (
        <footer className="scoreup-settings-footer">
            <p>Last login: {lastLogin ?? 'No sign-in recorded'}</p>
            <p>© 2026 ScoreUp. All rights reserved.</p>
        </footer>
    );
}
