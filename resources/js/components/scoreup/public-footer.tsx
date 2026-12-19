import { publicNavigation } from './public-navigation';
import { Link } from '@inertiajs/react';
import { ScoreUpLogo } from '@/components/scoreup/scoreup-logo';

export function PublicFooter() {
    return (
        <footer className="relative overflow-hidden bg-[#111827] text-white">
            <div className="pointer-events-none absolute -right-32 -top-32 h-72 w-72 rounded-full bg-[#E30613]/10 blur-3xl" />
            <div className="scoreup-public-container relative pt-12">
                <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr_1fr]">
                    <div>
                        <Link
                            href="/"
                            className="inline-flex items-center gap-3"
                        >
                            <div className="min-w-0">
                                <ScoreUpLogo className="w-44" />
                                <span className="scoreup-public-brand-caption">
                                    SuperUPSI Games
                                </span>
                            </div>
                        </Link>
                        <p className="mt-5 max-w-md text-sm leading-7 text-slate-400">
                            Follow upcoming matches, official results,
                            competition standings and the overall SuperUPSI
                            medal table in one place.
                        </p>
                    </div>

                    <div>
                        <p className="text-sm font-black uppercase tracking-[0.14em]">
                            Explore
                        </p>
                        <div className="mt-5 flex flex-col items-start gap-3">
                            {publicNavigation.map((item) => (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className="text-sm text-slate-400 transition hover:text-white"
                                >
                                    {item.name}
                                </Link>
                            ))}
                        </div>
                    </div>

                    <div>
                        <p className="text-sm font-black uppercase tracking-[0.14em]">
                            Staff Access
                        </p>
                        <p className="mt-5 text-sm leading-6 text-slate-400">
                            Authorized Administrators and Sports Technicians can
                            sign in to manage competition activities.
                        </p>
                        <Link
                            href="/login"
                            className="scoreup-public-login mt-5 inline-flex"
                        >
                            Staff Login →
                        </Link>
                    </div>
                </div>

                <div className="mt-10 border-t border-white/10 py-6 text-center text-xs text-slate-400">
                    <p>© 2026 ScoreUp. All rights reserved.</p>
                </div>
            </div>
        </footer>
    );
}
