import { Link } from '@inertiajs/react';
import { ArrowUpRight, CalendarDays, MapPin } from 'lucide-react';
import { TeamLogo } from '@/components/scoreup/team-logo';
import { malaysiaTime } from '@/components/tournament/ui';

type UpcomingTeam = {
    name: string;
    code: string | null;
    logo_url: string | null;
};

export type UpcomingFixture = {
    id: string;
    scheduled_start: string;
    venue: string | null;
    competition_id: string;
    category: string | null;
    matches: {
        competitions: { sports: { name: string } };
        home: { teams: UpcomingTeam } | null;
        away: { teams: UpcomingTeam } | null;
    };
};

function FixtureTeam({ team }: { team?: UpcomingTeam }) {
    const name = team?.name ?? 'To be determined';

    return (
        <div className="scoreup-upcoming-team">
            <TeamLogo name={team?.name ?? 'TBD'} code={team?.code} logoUrl={team?.logo_url} />
            <span>{name}</span>
        </div>
    );
}

export function UpcomingMatches({ fixtures }: { fixtures: UpcomingFixture[] }) {
    return (
        <section className="scoreup-public-upcoming" aria-labelledby="scoreup-upcoming-title">
            <div className="scoreup-upcoming-heading">
                <h2 id="scoreup-upcoming-title">
                    <CalendarDays aria-hidden="true" size={22} /> Upcoming Matches
                </h2>
                <Link href="/matches" className="scoreup-upcoming-all">
                    View All Matches <ArrowUpRight aria-hidden="true" size={15} />
                </Link>
            </div>

            {fixtures.length ? (
                <ul className="scoreup-upcoming-list" data-public-stagger>
                    {fixtures.map((fixture) => {
                        const { competitions, home, away } = fixture.matches;

                        return (
                            <li key={fixture.id}>
                                <Link
                                    href="/matches"
                                    data={{ competition: fixture.competition_id, match: fixture.id, day: 'all' }}
                                    className="scoreup-upcoming-fixture"
                                    data-public-card
                                    data-public-glow
                                    data-public-animate-on-enter
                                >
                                    <span className="scoreup-upcoming-fixture-meta">
                                        <span className="scoreup-upcoming-badges">
                                            <span>{competitions.sports.name}</span>
                                            {fixture.category && <span>{fixture.category}</span>}
                                        </span>
                                        <time dateTime={fixture.scheduled_start.replace(' ', 'T') + 'Z'}>
                                            {malaysiaTime(fixture.scheduled_start)}
                                        </time>
                                    </span>

                                    <div className="scoreup-upcoming-sides">
                                        <FixtureTeam team={home?.teams} />
                                        <span className="scoreup-upcoming-versus">VS</span>
                                        <FixtureTeam team={away?.teams} />
                                    </div>

                                    <span className="scoreup-upcoming-venue">
                                        <MapPin aria-hidden="true" size={15} />
                                        <span>{fixture.venue ?? 'Venue to be confirmed'}</span>
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            ) : (
                <div className="scoreup-upcoming-empty">
                    <CalendarDays aria-hidden="true" size={24} />
                    <p>No upcoming published matches yet.</p>
                </div>
            )}
        </section>
    );
}
