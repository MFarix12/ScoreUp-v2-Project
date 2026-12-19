import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    FixtureSummary,
    FormErrors,
    formatStatus,
    malaysiaInput,
    SelectField,
} from '@/components/tournament/ui';
import type { Fixture, Option } from '@/types/tournament';

type Props = {
    fixture: Fixture;
    competitionId: string;
    canSubmit: boolean;
    canSchedule: boolean;
    isAdmin: boolean;
    venues: Option[];
};

export default function FixtureActions({
    fixture,
    competitionId,
    canSubmit,
    canSchedule,
    isAdmin,
    venues,
}: Props) {
    const base = '/competitions/' + competitionId + '/fixtures/' + fixture.id;
    const adminBase = '/admin' + base;
    const scoreReady =
        fixture.home_participant_id &&
        fixture.away_participant_id &&
        !['cancelled', 'postponed'].includes(fixture.schedule_status ?? '');
    const scheduleOpen =
        canSchedule && venues.length > 0 && (isAdmin || !fixture.is_published);

    return (
        <article className="space-y-3 rounded-lg border bg-background p-3">
            <FixtureSummary fixture={fixture} />
            {scheduleOpen && (
                <details className="border-t pt-2">
                    <summary className="cursor-pointer text-sm font-medium">
                        {fixture.scheduled_start
                            ? 'Change schedule'
                            : 'Set schedule'}
                    </summary>
                    <ScheduleForm
                        key={[
                            fixture.venue_id,
                            fixture.scheduled_start,
                            fixture.scheduled_end,
                            fixture.schedule_status,
                            fixture.is_published,
                        ].join('|')}
                        fixture={fixture}
                        venues={venues}
                        isAdmin={isAdmin}
                        path={base + '/schedule'}
                    />
                </details>
            )}
            {canSubmit && scoreReady && !fixture.result_status && (
                <details className="border-t pt-2">
                    <summary className="cursor-pointer text-sm font-medium">
                        Submit result
                    </summary>
                    <ResultForm fixture={fixture} path={base + '/results'} />
                </details>
            )}
            {isAdmin &&
                fixture.result_id &&
                fixture.result_status === 'pending_validation' && (
                    <ReviewForm
                        key={fixture.result_id}
                        path={
                            adminBase +
                            '/results/' +
                            fixture.result_id +
                            '/review'
                        }
                    />
                )}
            {isAdmin &&
                scoreReady &&
                fixture.result_id &&
                fixture.result_status === 'official' && (
                    <details className="border-t pt-2">
                        <summary className="cursor-pointer text-sm font-medium">
                            Correct official result
                        </summary>
                        <ResultForm
                            key={fixture.result_id}
                            fixture={fixture}
                            path={
                                adminBase +
                                '/results/' +
                                fixture.result_id +
                                '/correct'
                            }
                            correcting
                        />
                    </details>
                )}
        </article>
    );
}

function ScheduleForm({
    fixture,
    venues,
    isAdmin,
    path,
}: {
    fixture: Fixture;
    venues: Option[];
    isAdmin: boolean;
    path: string;
}) {
    const form = useForm({
        venue_id: fixture.venue_id ?? venues[0]?.id ?? '',
        scheduled_start: malaysiaInput(fixture.scheduled_start),
        scheduled_end: malaysiaInput(fixture.scheduled_end),
        schedule_status: fixture.schedule_status ?? 'draft',
        is_published: Boolean(fixture.is_published),
        reason: fixture.schedule_reason ?? '',
    });

    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.put(path, { preserveScroll: true });
    }

    return (
        <form onSubmit={save} className="scoreup-form-grid mt-3">
            <SelectField
                label="Venue"
                value={form.data.venue_id}
                onChange={(event) =>
                    form.setData('venue_id', event.target.value)
                }
            >
                {venues.map((venue) => (
                    <option key={venue.id} value={venue.id}>
                        {venue.name}
                    </option>
                ))}
            </SelectField>
            <label className="grid gap-1 text-sm">
                Start (Malaysia time)
                <Input
                    required
                    type="datetime-local"
                    value={form.data.scheduled_start}
                    onChange={(event) =>
                        form.setData('scheduled_start', event.target.value)
                    }
                />
            </label>
            <label className="grid gap-1 text-sm">
                End (Malaysia time)
                <Input
                    required
                    type="datetime-local"
                    value={form.data.scheduled_end}
                    onChange={(event) =>
                        form.setData('scheduled_end', event.target.value)
                    }
                />
            </label>
            <SelectField
                label="Status"
                value={form.data.schedule_status}
                onChange={(event) => {
                    const status = event.target
                        .value as typeof form.data.schedule_status;
                    form.setData({
                        ...form.data,
                        schedule_status: status,
                        is_published:
                            status !== 'draft' && form.data.is_published,
                    });
                }}
            >
                {['draft', 'confirmed', 'postponed', 'cancelled'].map(
                    (status) => (
                        <option key={status} value={status}>
                            {formatStatus(status)}
                        </option>
                    ),
                )}
            </SelectField>
            <label className="grid gap-1 text-sm">
                Schedule note
                <Input
                    maxLength={500}
                    value={form.data.reason}
                    onChange={(event) =>
                        form.setData('reason', event.target.value)
                    }
                />
            </label>
            {isAdmin && (
                <label className="flex gap-2 text-sm">
                    <input
                        type="checkbox"
                        disabled={form.data.schedule_status === 'draft'}
                        checked={form.data.is_published}
                        onChange={(event) =>
                            form.setData('is_published', event.target.checked)
                        }
                    />
                    Publish this fixture
                </label>
            )}
            <FormErrors errors={form.errors} />
            <Button size="sm" disabled={form.processing}>
                Save schedule
            </Button>
        </form>
    );
}

function ResultForm({
    fixture,
    path,
    correcting = false,
}: {
    fixture: Fixture;
    path: string;
    correcting?: boolean;
}) {
    const form = useForm({
        home_score: fixture.home_score?.toString() ?? '',
        away_score: fixture.away_score?.toString() ?? '',
        winner_participant_id: fixture.winner_participant_id ?? '',
        notes: '',
        reason: '',
    });
    const tied =
        fixture.stage !== 'group' &&
        form.data.home_score !== '' &&
        form.data.away_score !== '' &&
        Number(form.data.home_score) === Number(form.data.away_score);
    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post(path, { preserveScroll: true });
    }
    return (
        <form onSubmit={save} className="scoreup-form-grid mt-3">
            <div className="scoreup-form-fields">
                <label className="grid gap-1 text-sm">
                    Home score
                    <Input
                        required
                        type="number"
                        min={0}
                        max={99999}
                        value={form.data.home_score}
                        onChange={(event) =>
                            form.setData('home_score', event.target.value)
                        }
                    />
                </label>
                <label className="grid gap-1 text-sm">
                    Away score
                    <Input
                        required
                        type="number"
                        min={0}
                        max={99999}
                        value={form.data.away_score}
                        onChange={(event) =>
                            form.setData('away_score', event.target.value)
                        }
                    />
                </label>
            </div>
            {tied && (
                <SelectField
                    required
                    label="Advancing team"
                    value={form.data.winner_participant_id}
                    onChange={(event) =>
                        form.setData(
                            'winner_participant_id',
                            event.target.value,
                        )
                    }
                >
                    <option value="">Pick the tie-break winner</option>
                    <option value={fixture.home_participant_id ?? ''}>
                        {fixture.home_team}
                    </option>
                    <option value={fixture.away_participant_id ?? ''}>
                        {fixture.away_team}
                    </option>
                </SelectField>
            )}
            <label className="grid gap-1 text-sm">
                Notes
                <Input
                    maxLength={2000}
                    value={form.data.notes}
                    onChange={(event) =>
                        form.setData('notes', event.target.value)
                    }
                />
            </label>
            {correcting && (
                <label className="grid gap-1 text-sm">
                    Reason for correction
                    <Input
                        required
                        maxLength={2000}
                        value={form.data.reason}
                        onChange={(event) =>
                            form.setData('reason', event.target.value)
                        }
                    />
                </label>
            )}
            <FormErrors errors={form.errors} />
            <Button size="sm" disabled={form.processing}>
                {correcting ? 'Save official correction' : 'Submit for review'}
            </Button>
        </form>
    );
}

function ReviewForm({ path }: { path: string }) {
    const form = useForm({ decision: 'approve', reason: '' });
    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        form.post(path, { preserveScroll: true });
    }
    return (
        <form onSubmit={save} className="scoreup-form-grid border-t pt-3">
            <SelectField
                label="Review result"
                value={form.data.decision}
                onChange={(event) =>
                    form.setData('decision', event.target.value)
                }
            >
                <option value="approve">Make official</option>
                <option value="reject">Reject</option>
            </SelectField>
            {form.data.decision === 'reject' && (
                <label className="grid gap-1 text-sm">
                    Reason for rejection
                    <Input
                        required
                        maxLength={2000}
                        value={form.data.reason}
                        onChange={(event) =>
                            form.setData('reason', event.target.value)
                        }
                    />
                </label>
            )}
            <FormErrors errors={form.errors} />
            <Button size="sm" disabled={form.processing}>
                {form.data.decision === 'approve'
                    ? 'Approve result'
                    : 'Reject result'}
            </Button>
        </form>
    );
}
