<?php

namespace App\Http\Controllers;

use App\Models\GamesEdition;
use App\ScoreUp\CompetitionAccess;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CompetitionRuleController extends Controller
{
    public function published(): Response
    {
        $edition = GamesEdition::query()->where('is_active', true)->where('is_public', true)->first();

        return Inertia::render('public/rules', [
            'edition' => $edition?->name,
            'rules' => $edition ? $this->rules()->where('rule.games_edition_id', $edition->id)
                ->where('rule.is_published', true)->get(['rule.id', 'rule.title', 'rule.content', 'sport.name as sport', 'competition.name as competition']) : [],
        ]);
    }

    public function index(CompetitionAccess $access): Response
    {
        return Inertia::render('admin/rules', [
            'rules' => $this->rules()->join('games_editions as edition', 'edition.id', '=', 'rule.games_edition_id')
                ->get(['rule.id', 'rule.title', 'rule.content', 'rule.sort_order', 'rule.is_published',
                    'edition.name as edition', 'sport.name as sport', 'competition.name as competition']),
            'editions' => GamesEdition::query()->orderByDesc('year')->get(['id', 'name', 'year']),
            'sports' => DB::table('sports')->orderBy('name')->get(['id', 'name', 'games_edition_id']),
            'competitions' => $access->competitions()->orderBy('competitions.name')->get(['competitions.id', 'competitions.name', 'competitions.sport_id']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'games_edition_id' => ['required', 'uuid', 'exists:games_editions,id'],
            'sport_id' => ['nullable', 'uuid', Rule::exists('sports', 'id')->where('games_edition_id', $request->string('games_edition_id')->value())],
            'competition_id' => ['nullable', 'uuid', Rule::exists('competitions', 'id')->where('sport_id', $request->string('sport_id')->value())],
            'title' => ['required', 'string', 'max:255'],
            'content' => ['required', 'string', 'max:20000'],
            'sort_order' => ['required', 'integer', 'between:-10000,10000'],
            'is_published' => ['required', 'boolean'],
        ]);

        $now = now();
        DB::table('competition_rules')->insert([
            ...$data, 'id' => (string) Str::uuid(), 'created_by' => $request->user()->id, 'updated_by' => $request->user()->id,
            'created_at' => $now, 'updated_at' => $now, 'published_at' => $data['is_published'] ? $now : null,
        ]);

        return to_route('admin.rules.index');
    }

    public function update(Request $request, string $rule): RedirectResponse
    {
        $request->validate(['is_published' => ['required', 'boolean']]);
        $query = DB::table('competition_rules')->where('id', $rule);
        abort_unless((clone $query)->exists(), 404);
        $published = $request->boolean('is_published');

        $query->update([
            'is_published' => $published, 'published_at' => $published ? now() : null,
            'updated_at' => now(), 'updated_by' => $request->user()->id,
        ]);

        return to_route('admin.rules.index');
    }

    public function destroy(string $rule): RedirectResponse
    {
        abort_if(DB::table('competition_rules')->where('id', $rule)->delete() === 0, 404);

        return to_route('admin.rules.index');
    }

    private function rules(): Builder
    {
        return DB::table('competition_rules as rule')
            ->leftJoin('sports as sport', 'sport.id', '=', 'rule.sport_id')
            ->leftJoin('competitions as competition', 'competition.id', '=', 'rule.competition_id')
            ->orderBy('rule.sort_order')->orderBy('rule.created_at')->orderBy('rule.id');
    }
}
