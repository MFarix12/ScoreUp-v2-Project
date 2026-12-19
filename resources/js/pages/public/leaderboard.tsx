import { Head } from '@inertiajs/react';
import {
    CompetitionBanner,
    CompetitionFilters,
    usePublicFilterNavigation,
} from '@/components/scoreup/public-competition';
import type { FilterCatalog } from '@/components/scoreup/public-competition';
import {
    PublicMedalTable,
    PublicPlacements,
    PublicStandings,
} from '@/components/scoreup/public-rankings';
import type { PublicGroupRow } from '@/components/scoreup/public-rankings';
import type { MedalRow, Placement } from '@/types/tournament';

export default function Leaderboard(
    props: FilterCatalog & {
        tab: 'medals' | 'standings';
        rows: (MedalRow & { position: number })[];
        standings: Record<string, PublicGroupRow[]>;
        placements: Placement[];
    },
) {
    const { edition, tab } = props;
    const filters = {
        ...props.filters,
        edition: edition?.id,
        tab: tab === 'standings' ? tab : undefined,
    };
    const sport = props.competitions.find(
        ({ id }) => id === filters.competition,
    )?.sport_name;
    const { change, loading, error } =
        usePublicFilterNavigation('/leaderboard');

    return (
        <>
            <Head title={tab === 'standings' ? 'Standings' : 'Leaderboard'} />
            <CompetitionBanner
                title="Leaderboard"
                edition={edition?.name}
                tabs={[
                    {
                        label: 'Medal Table',
                        href: '/leaderboard',
                        filters: {
                            edition: filters.edition,
                            team: filters.team,
                        },
                        active: tab === 'medals',
                    },
                    {
                        label: 'Standings',
                        href: '/leaderboard',
                        filters: { ...filters, tab: 'standings' },
                        active: tab === 'standings',
                    },
                ]}
            />
            <section
                className="scoreup-public-container scoreup-competition-content"
                aria-label="Competition rankings"
            >
                <CompetitionFilters
                    catalog={props}
                    mode={tab}
                    filters={filters}
                    reset={{ tab: filters.tab }}
                    onChange={change}
                />
                {tab === 'standings' ? (
                    <>
                        {(Object.keys(props.standings).length > 0 ||
                            !props.placements.length ||
                            loading ||
                            error) && (
                            <PublicStandings
                                groups={props.standings}
                                sport={sport}
                                loading={loading}
                                error={error}
                            />
                        )}
                        {props.placements.length > 0 && (
                            <section className="scoreup-match-day">
                                <h2>Final placements</h2>
                                <PublicPlacements rows={props.placements} />
                            </section>
                        )}
                    </>
                ) : (
                    <PublicMedalTable
                        rows={props.rows}
                        loading={loading}
                        error={error}
                    />
                )}
            </section>
        </>
    );
}
