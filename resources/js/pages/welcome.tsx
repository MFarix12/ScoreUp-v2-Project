import type { ReactNode } from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    CalendarDays,
    ChevronRight,
    Medal,
    Trophy,
} from 'lucide-react';
import { TeamLogo } from '@/components/scoreup/team-logo';
import { UpcomingMatches } from '@/components/scoreup/upcoming-matches';
import type { UpcomingFixture } from '@/components/scoreup/upcoming-matches';

type Team = { name: string; code: string | null; logo_url: string | null };
type Side = { id: string; teams: Team };
type Match = {
    match_code: string;
    competitions: { sports: { name: string } };
    home: Side | null;
    away: Side | null;
};
type Props = {
    edition: { id: string; name: string } | null;
    upcoming: UpcomingFixture[];
    recentResults: {
        id: string;
        home_score: number;
        away_score: number;
        winner_participant_id: string | null;
        matches: Match;
    }[];
    medalLeaders: {
        teamId: string;
        name: string;
        code: string | null;
        logoUrl: string | null;
        gold: number;
        silver: number;
        bronze: number;
    }[];
};

export default function Welcome({
    edition,
    upcoming,
    recentResults,
    medalLeaders,
}: Props) {
    return (
        <>
            <Head title="SuperUPSI Games" />
            <section className="scoreup-public-hero">
                <div className="scoreup-public-container scoreup-public-hero-inner">
                    <div className="flex flex-col justify-center">
                        <h1 className="scoreup-public-hero-title">
                            Follow every moment of the{' '}
                            <span>SuperUPSI Games.</span>
                        </h1>

                        <p className="scoreup-public-hero-copy">
                            {edition?.name ?? 'SuperUPSI Games'} schedules,
                            official results, standings and medal rankings in
                            one fast, public-friendly platform.
                        </p>

                        <div className="mt-8 flex flex-wrap gap-3">
                            <Link
                                href="/matches"
                                className="inline-flex items-center gap-2 rounded-xl bg-[#E30613] px-5 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-red-950/20 transition-colors hover:bg-[#B0000C]"
                            >
                                View Matches <ArrowRight className="h-4 w-4" />
                            </Link>
                            <Link
                                href="/leaderboard"
                                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3.5 text-sm font-extrabold text-white transition hover:bg-white/10"
                            >
                                Medal Leaderboard <Trophy className="h-4 w-4" />
                            </Link>
                        </div>
                    </div>

                    <UpcomingMatches fixtures={upcoming} />
                </div>
            </section>

            <section className="scoreup-public-container scoreup-public-section">
                <div
                    data-public-stagger
                    className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,.85fr)]"
                >
                    <div
                        data-public-card
                        className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm sm:p-7"
                    >
                        <div className="flex items-end justify-between gap-4">
                            <div>
                                <p className="text-xs font-black uppercase tracking-[0.18em] text-[#E30613]">
                                    Latest Action
                                </p>
                                <h2 className="mt-2 text-2xl font-black text-[#111827]">
                                    Recent Results
                                </h2>
                            </div>
                            <Link
                                href="/matches?status=completed&day=all"
                                className="flex items-center gap-1 text-sm font-bold text-[#E30613]"
                            >
                                View all <ChevronRight className="h-4 w-4" />
                            </Link>
                        </div>

                        <div
                            data-public-stagger
                            className="mt-6 grid gap-4 md:grid-cols-2"
                        >
                            {recentResults.length > 0 ? (
                                recentResults.map((result) => {
                                    const match = result.matches;
                                    const home = match?.home?.teams;
                                    const away = match?.away?.teams;
                                    const homeWon =
                                        result.winner_participant_id ===
                                        match?.home?.id;
                                    const awayWon =
                                        result.winner_participant_id ===
                                        match?.away?.id;

                                    return (
                                        <div
                                            key={result.id}
                                            data-public-card
                                            className="rounded-2xl border border-slate-200 p-4"
                                        >
                                            <div className="flex items-center justify-between gap-3 text-xs">
                                                <span className="font-black uppercase tracking-wide text-[#E30613]">
                                                    {match?.competitions?.sports
                                                        ?.name ?? 'Sport'}
                                                </span>
                                                <span className="text-slate-400">
                                                    {match?.match_code ??
                                                        'Match'}
                                                </span>
                                            </div>
                                            <div className="mt-4 space-y-3">
                                                <ScoreTeam
                                                    team={home}
                                                    score={result.home_score}
                                                    winner={homeWon}
                                                />
                                                <ScoreTeam
                                                    team={away}
                                                    score={result.away_score}
                                                    winner={awayWon}
                                                />
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <p className="text-sm text-slate-500">
                                    No published results yet.
                                </p>
                            )}
                        </div>
                    </div>

                    <div
                        data-public-card
                        data-public-glow
                        className="rounded-[28px] border border-white/10 bg-[#111827] p-6 text-white shadow-sm sm:p-7"
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-black uppercase tracking-[0.18em] text-red-300">
                                    Medal Watch
                                </p>
                                <h2 className="mt-2 text-2xl font-black">
                                    Top Teams
                                </h2>
                            </div>
                            <Medal className="h-6 w-6 text-[#E30613]" />
                        </div>

                        <div data-public-stagger className="mt-6 space-y-3">
                            {medalLeaders.length > 0 ? (
                                medalLeaders.map((row, index) => (
                                    <div
                                        key={row.teamId}
                                        data-public-card
                                        className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5"
                                    >
                                        <span className="w-6 text-center text-sm font-black text-slate-400">
                                            {index + 1}
                                        </span>
                                        <TeamLogo
                                            name={row.name}
                                            code={row.code}
                                            logoUrl={row.logoUrl}
                                            size="sm"
                                        />
                                        <div className="min-w-0 flex-1">
                                            <p className="min-w-0 break-words text-sm font-bold">
                                                {row.name}
                                            </p>
                                            <p className="text-xs text-slate-400">
                                                {row.gold +
                                                    row.silver +
                                                    row.bronze}{' '}
                                                medals
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-lg font-black text-amber-300">
                                                {row.gold}
                                            </p>
                                            <p className="text-[10px] uppercase text-slate-500">
                                                Gold
                                            </p>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <p className="text-sm text-slate-400">
                                    Medal standings will appear after
                                    competitions are completed.
                                </p>
                            )}
                        </div>

                        <Link
                            href="/leaderboard"
                            className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-[#E30613] px-4 py-3 text-sm font-black hover:bg-[#B0000C]"
                        >
                            Open Leaderboard <ArrowRight className="h-4 w-4" />
                        </Link>
                    </div>
                </div>

                <div
                    data-public-stagger
                    className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
                >
                    <QuickLink
                        title="Upcoming Matches"
                        text="See what is happening next."
                        href="/matches?status=upcoming"
                        icon={<CalendarDays className="h-5 w-5" />}
                    />
                    <QuickLink
                        title="Official Results"
                        text="Find out who won."
                        href="/matches?status=completed&day=all"
                        icon={<CheckIcon />}
                    />
                    <QuickLink
                        title="Standings"
                        text="See who leads each sport."
                        href="/leaderboard?tab=standings"
                        icon={<BarsIcon />}
                    />
                    <QuickLink
                        title="Leaderboard"
                        text="Compare overall medals."
                        href="/leaderboard"
                        icon={<Trophy className="h-5 w-5" />}
                    />
                </div>
            </section>
        </>
    );
}

function ScoreTeam({
    team,
    score,
    winner,
}: {
    team: Team | null | undefined;
    score: number | null;
    winner: boolean;
}) {
    return (
        <div
            className={`flex items-center gap-3 rounded-xl p-2 ${winner ? 'bg-emerald-50' : 'bg-slate-50'}`}
        >
            <TeamLogo
                name={team?.name ?? 'TBD'}
                code={team?.code}
                logoUrl={team?.logo_url}
                size="sm"
            />
            <p
                className={`min-w-0 flex-1 min-w-0 break-words text-sm font-bold ${winner ? 'text-emerald-800' : 'text-[#111827]'}`}
            >
                {team?.name ?? 'TBD'}
            </p>
            <span
                className={`text-xl font-black ${winner ? 'text-emerald-700' : 'text-[#111827]'}`}
            >
                {score ?? '-'}
            </span>
        </div>
    );
}

function QuickLink({
    title,
    text,
    href,
    icon,
}: {
    title: string;
    text: string;
    href: string;
    icon: ReactNode;
}) {
    return (
        <Link
            href={href}
            data-public-card
            data-public-glow
            className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-[#E30613]">
                {icon}
            </div>
            <h3 className="mt-4 font-black text-[#111827] group-hover:text-[#E30613]">
                {title}
            </h3>
            <p className="mt-1 text-sm text-slate-500">{text}</p>
        </Link>
    );
}

function CheckIcon() {
    return <span className="text-lg font-black">✓</span>;
}

function BarsIcon() {
    return <span className="text-lg font-black">≡</span>;
}
