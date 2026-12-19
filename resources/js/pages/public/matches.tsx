import { Head, usePage } from '@inertiajs/react';
import {
    CompetitionBanner,
    CompetitionFilters,
    DayNavigation,
    usePublicFilterNavigation,
} from '@/components/scoreup/public-competition';
import type { FilterCatalog } from '@/components/scoreup/public-competition';
import { MatchList, PublicBracket } from '@/components/scoreup/public-matches';
import type { PublicFixture } from '@/components/scoreup/public-matches';

export default function Matches(
    props: FilterCatalog & {
        tab: 'matches' | 'bracket';
        fixtures: PublicFixture[];
        days: string[];
        lastRound: number;
    },
) {
    const { edition, tab, fixtures, days, lastRound } = props;
    const [pathname, query] = usePage().url.split('?');
    const selectedMatch = new URLSearchParams(query).get('match');
    const title = edition ? edition.name + ' – Matches' : 'Matches';
    const filters = {
        ...props.filters,
        edition: edition?.id,
        tab: tab === 'bracket' ? tab : undefined,
    };
    const shared = {
        edition: filters.edition,
        sport: filters.sport,
        competition: filters.competition,
    };
    const { change, loading, error } = usePublicFilterNavigation(
        pathname === '/results' ? '/results' : '/matches',
    );

    return (
        <>
            <Head title={tab === 'bracket' ? 'Bracket' : title} />
            <CompetitionBanner
                title={title}
                tabs={[
                    {
                        label: 'Matches',
                        href: '/matches',
                        filters: tab === 'matches' ? filters : shared,
                        active: tab === 'matches',
                    },
                    {
                        label: 'Bracket',
                        href: '/matches',
                        filters: { ...shared, tab: 'bracket' },
                        active: tab === 'bracket',
                    },
                ]}
            />
            <section
                className="scoreup-public-container scoreup-competition-content"
                aria-label="Published fixtures"
            >
                <CompetitionFilters
                    catalog={props}
                    filters={filters}
                    reset={{ tab: filters.tab }}
                    onChange={change}
                    mode={tab}
                    dates={days}
                />
                {tab === 'bracket' ? (
                    error ? (
                        <p className="scoreup-competition-empty" role="alert">
                            {error}
                        </p>
                    ) : (
                        <div aria-busy={loading}>
                            <PublicBracket
                                fixtures={fixtures}
                                lastRound={lastRound}
                            />
                        </div>
                    )
                ) : (
                    <>
                        <DayNavigation
                            dates={days}
                            day={filters.day ?? 'all'}
                            start={edition?.start_date}
                            onChange={(day) => change({ ...filters, day })}
                        />
                        <MatchList
                            fixtures={fixtures}
                            selectedMatch={selectedMatch}
                            loading={loading}
                            error={error}
                        />
                    </>
                )}
            </section>
        </>
    );
}
