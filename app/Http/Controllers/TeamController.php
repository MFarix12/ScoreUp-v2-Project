<?php

namespace App\Http\Controllers;

use App\Models\GamesEdition;
use App\Models\Team;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class TeamController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('admin/teams', [
            'teams' => Team::query()->orderBy('name')->get()->map(fn (Team $team) => [
                ...$team->only(['id', 'name', 'short_name', 'games_edition_id', 'code', 'description', 'status']),
                'logo_url' => $team->logo_path ? Storage::disk('public')->url($team->logo_path) : null,
            ]),
            'editions' => GamesEdition::query()->orderByDesc('year')->get(['id', 'name', 'year']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        return $this->save($request, new Team);
    }

    public function update(Request $request, Team $team): RedirectResponse
    {
        return $this->save($request, $team);
    }

    private function save(Request $request, Team $team): RedirectResponse
    {
        if (is_string($request->input('code'))) {
            $request->merge(['code' => strtoupper($request->string('code')->trim()->value())]);
        }

        $attributes = $request->validate([
            'games_edition_id' => ['required', 'uuid', 'exists:games_editions,id'],
            'name' => ['required', 'string', 'max:255'],
            'short_name' => ['nullable', 'string', 'max:255'],
            'code' => ['required', 'string', 'max:32', Rule::unique('teams')->where('games_edition_id', $request->input('games_edition_id'))->ignore($team)],
            'description' => ['nullable', 'string', 'max:10000'],
            'status' => ['required', Rule::in(['active', 'inactive', 'withdrawn'])],
            'logo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'remove_logo' => ['sometimes', 'boolean'],
        ]);

        $disk = Storage::disk('public');
        $upload = $request->file('logo');
        $newPath = $upload?->store('team-logos', 'public');

        if ($newPath === false) {
            throw ValidationException::withMessages(['logo' => 'The team logo could not be uploaded.']);
        }

        try {
            $oldPath = DB::transaction(function () use ($team, $attributes, $newPath, $request): ?string {
                $current = $team->exists ? Team::query()->lockForUpdate()->findOrFail($team->id) : $team;
                $previousPath = $current->logo_path;
                $current->fill($attributes);

                if ($newPath || $request->boolean('remove_logo')) {
                    $current->logo_path = $newPath;
                }

                $current->save();

                return $current->logo_path !== $previousPath ? $previousPath : null;
            });
        } catch (Throwable $error) {
            if ($newPath) {
                $disk->delete($newPath);
            }

            throw $error;
        }

        if ($oldPath) {
            $disk->delete($oldPath);
        }

        return to_route('admin.teams.index');
    }
}
