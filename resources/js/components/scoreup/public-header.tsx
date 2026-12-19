import { publicNavigation } from './public-navigation';
import { ScoreUpLogo } from '@/components/scoreup/scoreup-logo';
import { Link, usePage } from '@inertiajs/react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { useId, useRef, useState } from 'react';

export function PublicHeader() {
    const pathname = usePage().url.split('?')[0];
    const section =
        pathname && ['/fixtures', '/schedule', '/results', '/bracket'].includes(pathname)
            ? '/matches'
            : pathname === '/standings' ? '/leaderboard' : pathname;
    const [mobileOpen, setMobileOpen] = useState(false);
    const menuId = useId();
    const toggle = useRef<HTMLButtonElement>(null);
    const close = () => setMobileOpen(false);

    return (
        <header
            className="scoreup-public-header"
            onKeyDown={(event) => {
                if (event.key === 'Escape' && mobileOpen) {
                    close();
                    toggle.current?.focus();
                }
            }}
        >
            <div className="scoreup-public-nav">
                <Link href="/" onClick={close} className="scoreup-public-brand">
                    <div className="min-w-0">
                        <ScoreUpLogo className="w-36 sm:w-44" />
                        <span className="scoreup-public-brand-caption">
                            SuperUPSI Games
                        </span>
                    </div>
                </Link>

                <nav
                    className="scoreup-public-desktop-nav"
                    aria-label="Main navigation"
                >
                    {publicNavigation.map(({ name, href }) => (
                        <Link
                            key={href}
                            href={href}
                            className="scoreup-public-nav-link"
                            aria-current={
                                section === href ? 'page' : undefined
                            }
                        >
                            {name}
                        </Link>
                    ))}
                </nav>

                <Link
                    href="/login"
                    className="scoreup-public-login scoreup-public-desktop-login"
                >
                    Staff Login <ArrowUpRight aria-hidden="true" size={15} />
                </Link>

                <button
                    ref={toggle}
                    type="button"
                    aria-label={
                        mobileOpen ? 'Close navigation' : 'Open navigation'
                    }
                    aria-controls={menuId}
                    aria-expanded={mobileOpen}
                    className="scoreup-public-menu-toggle"
                    onClick={() => setMobileOpen(!mobileOpen)}
                >
                    {mobileOpen ? (
                        <X aria-hidden="true" size={21} />
                    ) : (
                        <Menu aria-hidden="true" size={21} />
                    )}
                </button>
            </div>

            <nav
                id={menuId}
                className="scoreup-public-mobile-nav"
                aria-label="Mobile navigation"
                hidden={!mobileOpen}
            >
                {publicNavigation.map(({ name, href }) => (
                    <Link
                        key={href}
                        href={href}
                        onClick={close}
                        className="scoreup-public-nav-link"
                        aria-current={section === href ? 'page' : undefined}
                    >
                        {name}
                    </Link>
                ))}
                <Link
                    href="/login"
                    onClick={close}
                    className="scoreup-public-login"
                >
                    Staff Login <ArrowUpRight aria-hidden="true" size={15} />
                </Link>
            </nav>
        </header>
    );
}
