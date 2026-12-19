<?php

namespace App\Http\Controllers;

use App\Models\Announcement;
use App\Models\GamesEdition;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AnnouncementController extends Controller
{
    public function published(): Response
    {
        $edition = GamesEdition::query()->where('is_active', true)->where('is_public', true)->first();
        $now = now();

        return Inertia::render('public/announcements', [
            'edition' => $edition?->name,
            'announcements' => $edition ? Announcement::query()
                ->where('games_edition_id', $edition->id)
                ->where('is_published', true)
                ->where(fn ($query) => $query->whereNull('starts_at')->orWhere('starts_at', '<=', $now))
                ->where(fn ($query) => $query->whereNull('expires_at')->orWhere('expires_at', '>', $now))
                ->orderByRaw("CASE priority WHEN 'urgent' THEN 0 WHEN 'important' THEN 1 ELSE 2 END")
                ->orderByRaw('COALESCE(published_at, created_at) DESC')
                ->get(['id', 'title', 'body', 'priority', 'published_at', 'created_at', 'expires_at']) : [],
        ]);
    }

    public function index(): Response
    {
        return Inertia::render('admin/announcements', [
            'announcements' => Announcement::query()->latest()->get(),
            'editions' => GamesEdition::query()->orderByDesc('year')->get(['id', 'name', 'year']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $attributes = $request->validate([
            'games_edition_id' => ['required', 'uuid', 'exists:games_editions,id'],
            'title' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string', 'max:10000'],
            'priority' => ['required', Rule::in(['normal', 'important', 'urgent'])],
            'starts_at' => ['nullable', 'date_format:Y-m-d\TH:i'],
            'expires_at' => ['nullable', 'date_format:Y-m-d\TH:i', Rule::when($request->filled('starts_at'), 'after:starts_at')],
            'is_published' => ['required', 'boolean'],
        ]);

        foreach (['starts_at', 'expires_at'] as $field) {
            if (! empty($attributes[$field])) {
                $attributes[$field] = Carbon::parse($attributes[$field], 'Asia/Kuala_Lumpur')->utc();
            }
        }

        Announcement::query()->create([
            ...$attributes,
            'published_at' => $attributes['is_published'] ? now() : null,
            'created_by' => $request->user()->id,
            'updated_by' => $request->user()->id,
        ]);

        return to_route('admin.announcements.index');
    }

    public function update(Request $request, Announcement $announcement): RedirectResponse
    {
        $request->validate(['is_published' => ['required', 'boolean']]);
        $published = $request->boolean('is_published');
        $announcement->update([
            'is_published' => $published,
            'published_at' => $published ? ($announcement->published_at ?? now()) : null,
            'updated_by' => $request->user()->id,
        ]);

        return to_route('admin.announcements.index');
    }

    public function destroy(Announcement $announcement): RedirectResponse
    {
        $announcement->delete();

        return to_route('admin.announcements.index');
    }
}
