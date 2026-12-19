<?php

use App\Models\GamesEdition;
use App\Models\Team;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

function scoreUpEdition(array $overrides = []): array
{
    return array_replace([
        'name' => 'SuperUPSI Games',
        'year' => 2026,
        'start_date' => '2026-12-18',
        'end_date' => '2026-12-20',
        'status' => 'active',
        'is_active' => true,
        'is_public' => true,
    ], $overrides);
}

test('staff registration is closed and an unprivileged user cannot manage teams', function (): void {
    $this->get('/register')->assertNotFound();
    $this->post('/register', [])->assertNotFound();
    $this->get('/admin/teams')->assertRedirect('/login');

    $technician = User::factory()->create();
    $this->actingAs($technician)->get('/admin/teams')->assertForbidden();
    $this->post('/admin/editions', scoreUpEdition())->assertForbidden();
});

test('only the active published edition appears on the home page', function (): void {
    $admin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($admin)->post('/admin/editions', scoreUpEdition())->assertRedirect('/admin/editions');
    $previous = GamesEdition::query()->sole();

    $this->post('/admin/editions', scoreUpEdition(['name' => 'Next edition', 'is_public' => false]))
        ->assertRedirect('/admin/editions');
    expect($previous->fresh()->is_active)->toBeFalse();
    $this->get('/')->assertInertia(fn (Assert $page) => $page->where('edition', null));

    $current = GamesEdition::query()->where('is_active', true)->sole();
    $this->patch('/admin/editions/'.$current->id, scoreUpEdition(['name' => 'Next edition']))
        ->assertRedirect('/admin/editions');
    $this->get('/')->assertInertia(fn (Assert $page) => $page->where('edition.name', 'Next edition'));
});

test('an admin can create a team and manage its logo on the public disk', function (): void {
    Storage::fake('public');
    $admin = User::factory()->create(['role' => 'admin']);
    $edition = GamesEdition::query()->create(scoreUpEdition());
    $teamData = [
        'games_edition_id' => $edition->id,
        'name' => 'Example team',
        'code' => 'exa',
        'status' => 'active',
    ];

    $this->actingAs($admin)->post('/admin/teams', [
        ...$teamData,
        'logo' => UploadedFile::fake()->image('logo.png'),
    ])->assertRedirect('/admin/teams');

    $team = Team::query()->sole();
    $oldPath = $team->logo_path;
    expect($team->code)->toBe('EXA');
    Storage::disk('public')->assertExists($oldPath);

    $this->post('/admin/teams', $teamData)->assertSessionHasErrors('code');
    $this->patch('/admin/teams/'.$team->id, [...$teamData, 'remove_logo' => true])
        ->assertRedirect('/admin/teams');
    expect($team->fresh()->logo_path)->toBeNull();
    Storage::disk('public')->assertMissing($oldPath);
});

test('public announcements respect publication, edition and notice dates', function (): void {
    $admin = User::factory()->create(['role' => 'admin']);
    $edition = GamesEdition::query()->create(scoreUpEdition());
    $defaults = [
        'games_edition_id' => $edition->id,
        'body' => 'Check in before your event.',
        'priority' => 'normal',
        'is_published' => true,
    ];

    $this->actingAs($admin)->post('/admin/announcements', [
        ...$defaults,
        'title' => 'Check-in',
    ])->assertRedirect('/admin/announcements');
    $this->post('/admin/announcements', [
        ...$defaults,
        'title' => 'Draft notice',
        'is_published' => false,
    ])->assertRedirect('/admin/announcements');
    $this->post('/admin/announcements', [
        ...$defaults,
        'title' => 'Future notice',
        'starts_at' => '2099-01-01T09:00',
    ])->assertRedirect('/admin/announcements');

    $this->get('/announcements')->assertInertia(fn (Assert $page) => $page
        ->has('announcements', 1)->where('announcements.0.title', 'Check-in'));
});
