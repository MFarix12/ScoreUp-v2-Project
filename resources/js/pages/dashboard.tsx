import { Head, Link } from '@inertiajs/react';
import {
    BarChart3,
    CalendarDays,
    ClipboardCheck,
    ClipboardList,
    Layers3,
    Medal,
    Swords,
    UserRoundCog,
} from 'lucide-react';
import { StaffPageHeader } from '@/components/scoreup/staff-page-header';
import { StaffPanel } from '@/components/scoreup/staff-panel';
import { StaffStatCard } from '@/components/scoreup/staff-stat-card';
import { Button } from '@/components/ui/button';
import type { Edition } from '@/types/tournament';

type EditionSummary = Edition & {
    is_public: boolean;
    start_date: string;
    end_date: string;
};
type Summary = {
    competitions: number;
    fixtures: number;
    upcoming: number;
    pending: number;
    official: number;
    assignments: number;
};
type Props = {
    isAdmin: boolean;
    edition: EditionSummary | null;
    staffName: string;
    summary: Summary;
};

const adminActions = [
    { name: 'Games Editions', href: '/admin/editions', icon: CalendarDays },
    { name: 'Manage Competitions', href: '/admin/competitions', icon: Swords },
    { name: 'Review Results', href: '/admin/results', icon: ClipboardList },
    {
        name: 'Technician Assignments',
        href: '/admin/technician-assignments',
        icon: UserRoundCog,
    },
    { name: 'View Standings', href: '/admin/standings', icon: BarChart3 },
    { name: 'Medal Table', href: '/admin/medals', icon: Medal },
];
const technicianActions = [
    {
        name: 'Assigned Matches',
        href: '/technician/matches',
        icon: CalendarDays,
    },
    {
        name: 'My Result History',
        href: '/technician/results',
        icon: ClipboardList,
    },
];

const date = new Intl.DateTimeFormat('en-MY', {
    dateStyle: 'medium',
    timeZone: 'Asia/Kuala_Lumpur',
});

export default function Dashboard({
    isAdmin,
    edition,
    staffName,
    summary,
}: Props) {
    const action = isAdmin ? adminActions[1] : technicianActions[0];
    return (
        <div className="space-y-6">
            <Head
                title={
                    isAdmin
                        ? 'ScoreUp Dashboard'
                        : 'Sports Technician Dashboard'
                }
            />
            <StaffPageHeader
                description={
                    isAdmin
                        ? 'Manage SuperUPSI Games competitions, schedules, tournament progression and official results from one central workspace.'
                        : `Welcome, ${staffName}. Manage your assigned matches, submit competition results and track validation status.`
                }
                action={
                    <Button asChild>
                        <Link href={action.href}>{action.name}</Link>
                    </Button>
                }
            />
            <div className="scoreup-dashboard-stats">
                <StaffStatCard
                    label={isAdmin ? 'Competitions' : 'Assigned Matches'}
                    value={isAdmin ? summary.competitions : summary.fixtures}
                    icon={<Swords className="size-5" />}
                />
                <StaffStatCard
                    label="Upcoming Matches"
                    value={summary.upcoming}
                    icon={<CalendarDays className="size-5" />}
                />
                <StaffStatCard
                    label="Pending Validation"
                    value={summary.pending}
                    icon={<Layers3 className="size-5" />}
                />
                <StaffStatCard
                    label="Official Results"
                    value={summary.official}
                    icon={<ClipboardCheck className="size-5" />}
                />
            </div>
            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                {isAdmin && !edition ? (
                    <section className="flex flex-wrap items-center justify-between gap-4 scoreup-staff-card border-dashed border-red-200 bg-red-50 p-6 sm:p-7">
                        <div>
                            <p className="scoreup-type-status uppercase text-[#E30613]">
                                Games Edition
                            </p>
                            <h2 className="mt-2">No active games edition</h2>
                            <p className="mt-2 text-sm text-slate-600">
                                Create or activate a games edition to start
                                managing competitions.
                            </p>
                        </div>
                        <Button asChild>
                            <Link href="/admin/editions">Games Editions</Link>
                        </Button>
                    </section>
                ) : (
                    <section className="scoreup-staff-card scoreup-staff-card-dark overflow-hidden p-6 sm:p-7">
                        <div className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-[#E30613]/20 blur-3xl" />
                        <div className="pointer-events-none absolute -bottom-24 left-1/3 size-52 rounded-full bg-[#B0000C]/10 blur-3xl" />
                        <div className="relative flex flex-col items-start justify-between gap-5">
                            <div>
                                <div className="flex flex-wrap items-center gap-3">
                                    <span className="inline-flex items-center gap-2 rounded-full bg-red-500/10 px-3 py-1.5 scoreup-type-status uppercase text-red-300">
                                        <span className="size-2 rounded-full bg-[#E30613]" />
                                        {isAdmin
                                            ? 'Active Games Edition'
                                            : 'Technician Workspace'}
                                    </span>
                                    {edition && (
                                        <span
                                            className={
                                                'rounded-full px-3 py-1.5 scoreup-type-status uppercase ' +
                                                (edition.is_public
                                                    ? 'bg-green-400/10 text-green-300'
                                                    : 'bg-white/10 text-slate-300')
                                            }
                                        >
                                            {edition.is_public
                                                ? 'Public'
                                                : 'Private'}
                                        </span>
                                    )}
                                </div>
                                <h2 className="scoreup-type-card-title mt-5">
                                    {edition?.name ??
                                        'Match operations made simple.'}
                                </h2>
                                <p className="scoreup-type-description mt-3 max-w-2xl text-slate-300">
                                    {edition
                                        ? date.formatRange(
                                              new Date(edition.start_date),
                                              new Date(edition.end_date),
                                          )
                                        : 'Record scores for your assigned competitions and submit them for administrator validation.'}
                                </p>
                            </div>
                            {edition ? (
                                <Button asChild>
                                    <Link href="/admin/editions">
                                        Games Editions
                                    </Link>
                                </Button>
                            ) : (
                                <div className="grid w-full grid-cols-2 gap-3">
                                    <div className="rounded-2xl bg-white/10 p-4">
                                        <p className="scoreup-type-stat-label text-slate-300">
                                            Assignments
                                        </p>
                                        <p className="scoreup-type-stat-compact">
                                            {summary.assignments}
                                        </p>
                                    </div>
                                    <div className="rounded-2xl bg-white/10 p-4">
                                        <p className="scoreup-type-stat-label text-slate-300">
                                            Upcoming
                                        </p>
                                        <p className="scoreup-type-stat-compact">
                                            {summary.upcoming}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </section>
                )}
                <StaffPanel title="Quick Actions">
                    <div className="scoreup-dashboard-quick-actions">
                        {(isAdmin ? adminActions : technicianActions).map(
                            ({ name, href, icon: Icon }) => (
                                <Link
                                    key={href}
                                    href={href}
                                    className="flex min-w-0 items-center gap-3 rounded-xl border px-3 py-2 scoreup-type-action transition hover:border-red-200 hover:bg-red-50 hover:text-[#B0000C]"
                                >
                                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
                                        <Icon className="size-4" />
                                    </span>
                                    {name}
                                </Link>
                            ),
                        )}
                    </div>
                </StaffPanel>
            </div>
        </div>
    );
}
