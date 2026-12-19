import * as Dialog from '@radix-ui/react-dialog';
import { Form, Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    ArrowUpRight,
    Eye,
    EyeOff,
    LockKeyhole,
    Mail,
    X,
} from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import PasskeyVerify from '@/components/passkey-verify';
import { ScoreUpLogo } from '@/components/scoreup/scoreup-logo';
import { store } from '@/routes/login';
import { email as sendReset } from '@/routes/password';
import '@fontsource-variable/raleway/wght.css';
import '../../../css/scoreup-login.css';

export default function Login({
    status,
    canResetPassword,
}: {
    status?: string;
    canResetPassword: boolean;
}) {
    const [shown, setShown] = useState(false);
    const [email, setEmail] = useState('');
    const [recoveryOpen, setRecoveryOpen] = useState(false);
    const [recoveryEmail, setRecoveryEmail] = useState('');

    return (
        <main className="scoreup-login">
            <Head title="Staff Login" />
            <div className="scoreup-login-card">
                <section
                    className="scoreup-login-brand"
                    aria-labelledby="login-brand-title"
                >
                    <Link href="/" className="scoreup-login-logo">
                        <ScoreUpLogo className="w-44 sm:w-52" />
                    </Link>
                    <div className="scoreup-login-brand-copy">
                        <p className="scoreup-login-eyebrow">
                            Welcome to ScoreUp
                        </p>
                        <h2 id="login-brand-title">
                            <span>Manage every match.</span>{' '}
                            <span>Track every result.</span>
                        </h2>
                        <p>
                            The competition management platform for SuperUPSI
                            Games, from scheduling and match results to
                            tournament progression and public standings.
                        </p>
                    </div>
                </section>

                <section
                    className="scoreup-login-panel"
                    aria-labelledby="login-title"
                >
                    <div className="scoreup-login-content">
                        <header className="scoreup-login-heading">
                            <p className="scoreup-login-eyebrow">
                                Staff Access
                            </p>
                            <h1 id="login-title">Welcome back</h1>
                            <p>
                                Sign in to access your ScoreUp administration or
                                sports technician workspace.
                            </p>
                        </header>

                        {status && (
                            <p role="status" className="scoreup-login-status">
                                {status}
                            </p>
                        )}

                        <Dialog.Root
                            open={recoveryOpen}
                            onOpenChange={(open) => {
                                if (open) setRecoveryEmail(email);
                                setRecoveryOpen(open);
                            }}
                        >
                            <Form
                                {...store.form()}
                                resetOnSuccess={['password']}
                                className="scoreup-login-form"
                            >
                                {({ processing, errors }) => {
                                    const emailError = recoveryOpen
                                        ? undefined
                                        : errors.email;
                                    return (
                                        <>
                                            <div className="scoreup-login-field">
                                                <label htmlFor="email">
                                                    Email address
                                                </label>
                                                <div className="scoreup-login-input-wrap">
                                                    <Mail
                                                        aria-hidden="true"
                                                        className="scoreup-login-field-icon"
                                                    />
                                                    <input
                                                        id="email"
                                                        name="email"
                                                        type="email"
                                                        autoComplete="email"
                                                        placeholder="name@example.com"
                                                        required
                                                        value={email}
                                                        onChange={(event) =>
                                                            setEmail(
                                                                event.target
                                                                    .value,
                                                            )
                                                        }
                                                        aria-invalid={Boolean(
                                                            emailError,
                                                        )}
                                                        aria-describedby={
                                                            emailError
                                                                ? 'login-email-error'
                                                                : undefined
                                                        }
                                                    />
                                                </div>
                                                <InputError
                                                    id="login-email-error"
                                                    className="scoreup-login-error"
                                                    role="alert"
                                                    message={emailError}
                                                />
                                            </div>

                                            <div className="scoreup-login-field">
                                                <label htmlFor="password">
                                                    Password
                                                </label>
                                                <div className="scoreup-login-input-wrap">
                                                    <LockKeyhole
                                                        aria-hidden="true"
                                                        className="scoreup-login-field-icon"
                                                    />
                                                    <input
                                                        id="password"
                                                        name="password"
                                                        type={
                                                            shown
                                                                ? 'text'
                                                                : 'password'
                                                        }
                                                        autoComplete="current-password"
                                                        placeholder="Enter your password"
                                                        required
                                                        className="scoreup-login-password"
                                                        aria-invalid={Boolean(
                                                            errors.password,
                                                        )}
                                                        aria-describedby={
                                                            errors.password
                                                                ? 'login-password-error'
                                                                : undefined
                                                        }
                                                    />
                                                    <button
                                                        type="button"
                                                        aria-label={
                                                            shown
                                                                ? 'Hide password'
                                                                : 'Show password'
                                                        }
                                                        aria-controls="password"
                                                        onClick={() =>
                                                            setShown(!shown)
                                                        }
                                                        className="scoreup-login-eye"
                                                    >
                                                        {shown ? (
                                                            <EyeOff
                                                                aria-hidden="true"
                                                                size={19}
                                                            />
                                                        ) : (
                                                            <Eye
                                                                aria-hidden="true"
                                                                size={19}
                                                            />
                                                        )}
                                                    </button>
                                                </div>
                                                <InputError
                                                    id="login-password-error"
                                                    className="scoreup-login-error"
                                                    role="alert"
                                                    message={errors.password}
                                                />
                                            </div>

                                            <div className="scoreup-login-options">
                                                <label>
                                                    <input
                                                        type="checkbox"
                                                        name="remember"
                                                        value="on"
                                                    />
                                                    Keep me signed in
                                                </label>
                                                {canResetPassword && (
                                                    <Dialog.Trigger
                                                        type="button"
                                                        className="scoreup-login-link"
                                                    >
                                                        Forgot password?
                                                    </Dialog.Trigger>
                                                )}
                                            </div>

                                            <button
                                                type="submit"
                                                className="scoreup-login-primary"
                                                disabled={processing}
                                                data-test="login-button"
                                            >
                                                {processing
                                                    ? 'Signing in…'
                                                    : 'Sign In'}
                                                <ArrowRight
                                                    aria-hidden="true"
                                                    size={17}
                                                />
                                            </button>
                                        </>
                                    );
                                }}
                            </Form>

                            {canResetPassword && (
                                <Dialog.Portal>
                                    <Dialog.Overlay className="scoreup-login-overlay" />
                                    <Dialog.Content className="scoreup-login-dialog">
                                        <div className="scoreup-login-dialog-header">
                                            <div>
                                                <p className="scoreup-login-eyebrow">
                                                    Account Recovery
                                                </p>
                                                <Dialog.Title>
                                                    Forgot password?
                                                </Dialog.Title>
                                            </div>
                                            <Dialog.Close
                                                aria-label="Close password recovery"
                                                className="scoreup-login-close"
                                            >
                                                <X
                                                    aria-hidden="true"
                                                    size={20}
                                                />
                                            </Dialog.Close>
                                        </div>
                                        <Dialog.Description className="scoreup-login-description">
                                            Enter your registered email address
                                            to receive a password reset link.
                                        </Dialog.Description>
                                        <Form
                                            {...sendReset.form()}
                                            className="scoreup-login-form"
                                            onSuccess={() =>
                                                setRecoveryOpen(false)
                                            }
                                            options={{ preserveScroll: true }}
                                        >
                                            {({ processing, errors }) => (
                                                <>
                                                    <div className="scoreup-login-field">
                                                        <label htmlFor="recovery-email">
                                                            Email address
                                                        </label>
                                                        <div className="scoreup-login-input-wrap">
                                                            <Mail
                                                                aria-hidden="true"
                                                                className="scoreup-login-field-icon"
                                                            />
                                                            <input
                                                                id="recovery-email"
                                                                name="email"
                                                                type="email"
                                                                autoComplete="email"
                                                                required
                                                                value={
                                                                    recoveryEmail
                                                                }
                                                                onChange={(
                                                                    event,
                                                                ) =>
                                                                    setRecoveryEmail(
                                                                        event
                                                                            .target
                                                                            .value,
                                                                    )
                                                                }
                                                                placeholder="name@example.com"
                                                                aria-invalid={Boolean(
                                                                    errors.email,
                                                                )}
                                                                aria-describedby={
                                                                    errors.email
                                                                        ? 'recovery-email-error'
                                                                        : undefined
                                                                }
                                                            />
                                                        </div>
                                                        <InputError
                                                            id="recovery-email-error"
                                                            className="scoreup-login-error"
                                                            role="alert"
                                                            message={
                                                                errors.email
                                                            }
                                                        />
                                                    </div>
                                                    <button
                                                        type="submit"
                                                        className="scoreup-login-primary"
                                                        disabled={processing}
                                                    >
                                                        {processing
                                                            ? 'Sending…'
                                                            : 'Send reset link'}
                                                    </button>
                                                </>
                                            )}
                                        </Form>
                                    </Dialog.Content>
                                </Dialog.Portal>
                            )}
                        </Dialog.Root>

                        <div className="scoreup-login-passkey">
                            <PasskeyVerify separator={false} />
                        </div>
                        <footer className="scoreup-login-footer">
                            <Link href="/" className="scoreup-login-link">
                                Visit the public ScoreUp portal{' '}
                                <ArrowUpRight aria-hidden="true" size={15} />
                            </Link>
                            <p>
                                Authorized personnel only. Public visitors can
                                view competition information without an account.
                            </p>
                        </footer>
                    </div>
                </section>
            </div>
        </main>
    );
}
