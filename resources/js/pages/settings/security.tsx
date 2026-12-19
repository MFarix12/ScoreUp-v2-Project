import { Form, Head, router } from '@inertiajs/react';
import { LockKeyhole } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import SecurityController from '@/actions/App/Http/Controllers/Settings/SecurityController';
import { ConfirmSecurityAction } from '@/components/scoreup/confirm-security-action';
import { StaffPanel } from '@/components/scoreup/staff-panel';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { edit } from '@/routes/security';
/* @chisel-passkeys */
import type { Props as ManagePasskeysProps } from '@/components/manage-passkeys';
import ManagePasskeys from '@/components/manage-passkeys';
/* @end-chisel-passkeys */
/* @chisel-2fa */
import type { Props as ManageTwoFactorProps } from '@/components/manage-two-factor';
import ManageTwoFactor from '@/components/manage-two-factor';
/* @end-chisel-2fa */

// oxfmt-ignore
type Props = {
    passwordRules: string;
    confirmationExpiresAt: number | null;
    confirmationSecondsRemaining: number;
    passkeysNeedReauthentication?: boolean;
    hasPasskeys?: boolean;
    twoFactorNeedsReauthentication?: boolean;
} /* @chisel-passkeys */ & ManagePasskeysProps /* @end-chisel-passkeys */ /* @chisel-2fa */ &
    ManageTwoFactorProps; /* @end-chisel-2fa */

export default function Security(props: Props) {
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);
    const [requestedAction, setRequestedAction] = useState<string>();
    const [expiredConfirmation, setExpiredConfirmation] = useState<number | null>(null);
    const { confirmationExpiresAt, confirmationSecondsRemaining } = props;
    const isConfirmed = confirmationExpiresAt !== null && confirmationExpiresAt !== expiredConfirmation;

    useEffect(() => {
        if (confirmationExpiresAt === null) return;

        const remaining = Math.max(
            0,
            Math.min(
                confirmationSecondsRemaining * 1000,
                confirmationExpiresAt * 1000 - Date.now(),
            ),
        );
        const expiration = window.setTimeout(
            () => setExpiredConfirmation(confirmationExpiresAt),
            remaining,
        );

        return () => window.clearTimeout(expiration);
    }, [confirmationExpiresAt, confirmationSecondsRemaining]);

    return (
        <>
            <Head title="Security" />

            <StaffPanel
                title="Update password"
                description="Ensure your account is using a long, random password to stay secure"
            >
                <Form
                    {...SecurityController.update.form()}
                    options={{
                        preserveScroll: true,
                    }}
                    resetOnError={[
                        'password',
                        'password_confirmation',
                        'current_password',
                    ]}
                    resetOnSuccess
                    onError={(errors) => {
                        if (errors.password) {
                            passwordInput.current?.focus();
                        }

                        if (errors.current_password) {
                            currentPasswordInput.current?.focus();
                        }
                    }}
                    className="max-w-3xl space-y-6"
                >
                    {({ errors, processing }) => (
                        <>
                            <div className="grid gap-2">
                                <Label htmlFor="current_password">
                                    Current password
                                </Label>

                                <PasswordInput
                                    id="current_password"
                                    ref={currentPasswordInput}
                                    name="current_password"
                                    className="block w-full"
                                    autoComplete="current-password"
                                    placeholder="Current password"
                                />

                                <InputError message={errors.current_password} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="password">New password</Label>

                                <PasswordInput
                                    id="password"
                                    ref={passwordInput}
                                    name="password"
                                    className="block w-full"
                                    autoComplete="new-password"
                                    placeholder="New password"
                                    passwordrules={props.passwordRules}
                                />

                                <InputError message={errors.password} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="password_confirmation">
                                    Confirm password
                                </Label>

                                <PasswordInput
                                    id="password_confirmation"
                                    name="password_confirmation"
                                    className="block w-full"
                                    autoComplete="new-password"
                                    placeholder="Confirm password"
                                    passwordrules={props.passwordRules}
                                />

                                <InputError
                                    message={errors.password_confirmation}
                                />
                            </div>

                            <div className="scoreup-form-actions">
                                <Button
                                    disabled={processing}
                                    data-test="update-password-button"
                                >
                                    Save
                                </Button>
                            </div>
                        </>
                    )}
                </Form>
            </StaffPanel>

            {/* @chisel-passkeys */}
            {props.canManagePasskeys && props.passkeysNeedReauthentication && !isConfirmed ? (
                <StaffPanel
                    title="Passkeys"
                    description="Manage your passkeys for passwordless sign-in"
                >
                    {!props.hasPasskeys && (
                        <p className="mb-4 text-muted-foreground">No passkeys yet.</p>
                    )}
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => setRequestedAction('manage your passkeys')}
                    >
                        <LockKeyhole aria-hidden="true" />
                        Manage passkeys
                    </Button>
                </StaffPanel>
            ) : (
                <ManagePasskeys
                    canManagePasskeys={props.canManagePasskeys}
                    passkeys={props.passkeys}
                />
            )}
            {/* @end-chisel-passkeys */}

            {/* @chisel-2fa */}
            {props.canManageTwoFactor && props.twoFactorNeedsReauthentication && !isConfirmed ? (
                <StaffPanel
                    title="Two-factor authentication"
                    description={props.twoFactorEnabled
                        ? 'Two-factor authentication is enabled.'
                        : 'Two-factor authentication is disabled.'}
                >
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => setRequestedAction('manage two-factor authentication')}
                    >
                        <LockKeyhole aria-hidden="true" />
                        Manage two-factor authentication
                    </Button>
                </StaffPanel>
            ) : (
                <ManageTwoFactor
                    canManageTwoFactor={props.canManageTwoFactor}
                    requiresConfirmation={props.requiresConfirmation}
                    twoFactorEnabled={props.twoFactorEnabled}
                />
            )}
            {/* @end-chisel-2fa */}

            {requestedAction && (
                <ConfirmSecurityAction
                    action={requestedAction}
                    hasPasskeys={props.hasPasskeys ?? false}
                    onClose={() => setRequestedAction(undefined)}
                    onVerified={() => router.reload({
                        onSuccess: () => setRequestedAction(undefined),
                    })}
                />
            )}
        </>
    );
}

Security.layout = {
    breadcrumbs: [
        {
            title: 'Security settings',
            href: edit(),
        },
    ],
};
