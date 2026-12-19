import { ScoreUpLogo } from '@/components/scoreup/scoreup-logo';
import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';

export default function AuthLayout({
    title = '',
    description = '',
    children,
}: {
    title?: string;
    description?: string;
    children: ReactNode;
}) {
    return (
        <main className="scoreup-auth min-h-screen bg-[#F5F6F8] text-[#111827]">
            <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
                <section className="relative hidden overflow-hidden bg-[#111827] text-white lg:flex lg:flex-col lg:justify-between">
                    {/* Background effects */}
                    <div className="pointer-events-none absolute inset-0">
                        <div className="absolute -left-32 -top-32 h-[450px] w-[450px] rounded-full bg-[#E30613]/20 blur-3xl" />

                        <div className="absolute -bottom-40 right-0 h-[500px] w-[500px] rounded-full bg-[#B0000C]/20 blur-3xl" />

                        <div
                            className="absolute inset-0 opacity-[0.04]"
                            style={{
                                backgroundImage:
                                    'linear-gradient(rgba(255,255,255,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.35) 1px, transparent 1px)',
                                backgroundSize: '54px 54px',
                            }}
                        />

                        <div className="absolute right-[10%] top-[18%] h-64 w-64 rotate-12 rounded-[52px] border border-white/5 bg-white/[0.02]" />

                        <div className="absolute bottom-[16%] left-[12%] h-48 w-48 -rotate-12 rounded-[44px] border border-red-500/10 bg-[#E30613]/5" />
                    </div>

                    <div className="relative z-10 p-10">
                        <Link href="/" className="inline-block">
                            <ScoreUpLogo className="w-56" />
                            <span className="mt-2 block text-xs font-medium text-slate-400">
                                SuperUPSI Games
                            </span>
                        </Link>
                    </div>
                    {/* Main branding */}
                    <div className="relative z-10 max-w-2xl px-10 pb-10 xl:px-16">
                        <span className="inline-flex items-center gap-2 rounded-full border border-red-400/20 bg-red-500/10 px-4 py-2 text-xs font-black uppercase tracking-[0.18em] text-red-200">
                            <span className="h-2 w-2 rounded-full bg-[#E30613]" />
                            Competition Management
                        </span>

                        <h1 className="mt-8 text-5xl font-black leading-[1.05] tracking-tight xl:text-6xl">
                            Manage every match.
                            <br />
                            Track every result.
                        </h1>

                        <p className="mt-6 max-w-xl text-base leading-8 text-slate-300">
                            The centralized competition management platform for
                            SuperUPSI Games — from tournament scheduling and
                            match results to automatic progression and public
                            standings.
                        </p>

                        <div className="mt-10 grid max-w-xl grid-cols-3 gap-3">
                            <span className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm font-bold">
                                Manage
                            </span>

                            <span className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm font-bold">
                                Compete
                            </span>

                            <span className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm font-bold">
                                Score
                            </span>
                        </div>
                    </div>

                    {/* Bottom */}
                    <div className="relative z-10 flex items-center justify-between border-t border-white/10 px-10 py-6 text-xs text-slate-500">
                        <span>ScoreUp</span>
                        <span>Universiti Pendidikan Sultan Idris</span>
                    </div>
                </section>
                <section className="relative flex min-h-screen items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
                    <div className="w-full max-w-md">
                        <Link
                            href="/"
                            className="mb-10 flex w-fit items-center gap-3 lg:hidden"
                        >
                            <div>
                                <ScoreUpLogo className="w-40" onLight />
                                <span className="mt-2 block text-xs font-medium text-slate-500">
                                    SuperUPSI Games
                                </span>
                            </div>
                        </Link>
                        <p className="text-xs font-black uppercase tracking-[0.2em] text-[#E30613]">
                            Staff Access
                        </p>
                        {title && (
                            <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
                                {title}
                            </h2>
                        )}
                        {description && (
                            <p className="mt-3 text-sm leading-6 text-slate-500">
                                {description}
                            </p>
                        )}
                        <div className="flow-root">{children}</div>
                    </div>
                </section>
            </div>
        </main>
    );
}
