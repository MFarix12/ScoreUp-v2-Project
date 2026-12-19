<?php

namespace App\Http\Controllers;

use App\Models\GamesEdition;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class GamesEditionController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('admin/editions', [
            'editions' => GamesEdition::query()->orderByDesc('year')->orderBy('name')->get(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        return $this->save($request, new GamesEdition);
    }

    public function update(Request $request, GamesEdition $edition): RedirectResponse
    {
        return $this->save($request, $edition);
    }

    private function save(Request $request, GamesEdition $edition): RedirectResponse
    {
        $attributes = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'year' => ['required', 'integer', 'between:1900,2200'],
            'start_date' => ['required', 'date_format:Y-m-d'],
            'end_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:start_date'],
            'status' => ['required', Rule::in(['draft', 'active', 'completed', 'archived'])],
            'is_active' => ['required', 'boolean'],
            'is_public' => ['required', 'boolean'],
        ]);

        DB::transaction(function () use ($edition, $attributes): void {
            if ($attributes['is_active']) {
                GamesEdition::query()->where('is_active', true)
                    ->when($edition->exists, fn ($query) => $query->whereKeyNot($edition->id))
                    ->update(['is_active' => false]);
            }

            $edition->fill($attributes)->save();
        }, attempts: 3);

        return to_route('admin.editions.index');
    }
}
