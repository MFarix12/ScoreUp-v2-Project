import { Head } from '@inertiajs/react';
import { BookOpen, Trophy } from 'lucide-react';
import { PublicEmptyState } from '@/components/scoreup/public-empty-state';
import { PublicPageHeader } from '@/components/scoreup/public-page-header';

type Rule = {
    id: string;
    title: string;
    content: string;
    sport: string | null;
    competition: string | null;
};

export default function Rules({
    edition,
    rules,
}: {
    edition: string | null;
    rules: Rule[];
}) {
    return (
        <>
            <Head title="Competition Rules" />
            <PublicPageHeader
                eyebrow="Official Information"
                title="Competition Rules"
                description={
                    'Published rules and competition information for ' +
                    (edition ?? 'the current SuperUPSI Games') +
                    '.'
                }
            />
            <section className="scoreup-public-container scoreup-public-section">
                {rules.length === 0 ? (
                    <PublicEmptyState
                        title="No published rules yet"
                        description="Official competition rules will appear here once published by the administrator."
                        icon={<BookOpen className="size-6" />}
                    />
                ) : (
                    <ol
                        data-public-stagger
                        className="scoreup-public-card-grid items-start"
                    >
                        {rules.map((rule, index) => (
                            <li
                                key={rule.id}
                                data-public-card
                                data-public-glow
                                className="rounded-[28px] border border-slate-200 bg-white shadow-sm"
                            >
                                <article className="flex gap-4 p-6 sm:p-7">
                                    <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-red-50 text-sm font-black text-[#E30613]">
                                        {index + 1}
                                    </span>
                                    <div className="min-w-0">
                                        <p className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500">
                                            <Trophy
                                                aria-hidden="true"
                                                className="size-3.5"
                                            />
                                            {rule.sport ?? 'General'}
                                            {rule.competition &&
                                                ' · ' + rule.competition}
                                        </p>
                                        <h2 className="mt-2 text-xl font-black">
                                            {rule.title}
                                        </h2>
                                        <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                                            {rule.content}
                                        </p>
                                    </div>
                                </article>
                            </li>
                        ))}
                    </ol>
                )}
            </section>
        </>
    );
}
