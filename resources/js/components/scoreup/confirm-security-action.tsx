import { useHttp } from '@inertiajs/react';
import { useId } from 'react';
import type { FormEvent } from 'react';
/* @chisel-passkeys */
import {
    index as confirmOptions,
    store as confirmPasskey,
} from '@/actions/Laravel/Passkeys/Http/Controllers/PasskeyConfirmationController';
import PasskeyVerify from '@/components/passkey-verify';
/* @end-chisel-passkeys */
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { store as confirmPassword } from '@/routes/password/confirm';

export function ConfirmSecurityAction({
    action,
    hasPasskeys,
    onClose,
    onVerified,
}: {
    action: string;
    hasPasskeys: boolean;
    onClose: () => void;
    onVerified: () => void;
}) {
    const id = useId();
    const { data, setData, errors, setError, processing, submit } = useHttp({
        password: '',
    });

    function verify(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        void submit(confirmPassword(), {
            onSuccess: onVerified,
            onNetworkError: () => {
                setError('password', 'Could not connect. Please try again.');
                return false;
            },
            onHttpException: (response) => {
                setError(
                    'password',
                    response.status === 429
                        ? 'Too many attempts. Please wait before trying again.'
                        : 'Could not confirm your identity. Please try again.',
                );
                return false;
            },
        }).catch(() => {
            // useHttp sets the validation message returned by Fortify.
        });
    }

    return (
        <Dialog open onOpenChange={(open) => !open && !processing && onClose()}>
            <DialogContent>
                <DialogTitle>Confirm your identity</DialogTitle>
                <DialogDescription>
                    Confirm your identity to {action}.
                </DialogDescription>
                {/* @chisel-passkeys */}
                {hasPasskeys && (
                    <PasskeyVerify
                        routes={{ options: confirmOptions(), submit: confirmPasskey() }}
                        label="Confirm with passkey"
                        loadingLabel="Confirming…"
                        separator={false}
                        onVerified={onVerified}
                    />
                )}
                {/* @end-chisel-passkeys */}
                <form onSubmit={verify} className="grid gap-4">
                    <div className="grid gap-2">
                        <Label htmlFor={id}>Password</Label>
                        <PasswordInput
                            id={id}
                            name="password"
                            value={data.password}
                            onChange={(event) => setData('password', event.target.value)}
                            autoComplete="current-password"
                            required
                        />
                        {errors.password && (
                            <div role="alert">
                                <InputError message={errors.password} />
                            </div>
                        )}
                    </div>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button" variant="outline" disabled={processing}>
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button disabled={processing}>
                            {processing ? 'Confirming…' : 'Confirm password'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
