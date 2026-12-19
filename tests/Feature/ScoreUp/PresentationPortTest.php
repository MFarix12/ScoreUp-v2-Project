<?php

use App\Models\GamesEdition;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;

test('the restored rules page only shows rules published in the active public edition', function (): void {
    $edition = GamesEdition::query()->create([
        'name' => 'SuperUPSI Games', 'year' => 2026, 'start_date' => '2026-12-18',
        'end_date' => '2026-12-20', 'status' => 'active', 'is_active' => true, 'is_public' => true,
    ]);
    $admin = User::factory()->create(['role' => 'admin']);
    $fields = [
        'games_edition_id' => $edition->id, 'title' => 'Check-in', 'content' => 'Arrive 20 minutes before kickoff.',
        'sort_order' => 1, 'is_published' => false,
    ];

    $this->post('/admin/rules', $fields)->assertRedirect('/login');
    $this->actingAs($admin)->post('/admin/rules', $fields)->assertRedirect('/admin/rules');
    $rule = DB::table('competition_rules')->sole();
    $this->get('/rules')->assertInertia(fn (Assert $page) => $page->component('public/rules')->has('rules', 0));
    $this->patch('/admin/rules/'.$rule->id, ['is_published' => true])->assertRedirect('/admin/rules');
    $this->get('/rules')->assertInertia(fn (Assert $page) => $page
        ->where('edition', 'SuperUPSI Games')->has('rules', 1)->where('rules.0.title', 'Check-in'));
    $edition->update(['is_public' => false]);
    $this->get('/rules')->assertInertia(fn (Assert $page) => $page->where('edition', null)->has('rules', 0));
});

test('the restored staff navigation points to the correct role-specific screens', function (): void {
    $admin = User::factory()->create(['role' => 'admin']);
    $this->actingAs($admin)->get('/dashboard')->assertInertia(fn (Assert $page) => $page->where('isAdmin', true)->has('summary'));
    foreach (['sports', 'venues', 'participants', 'tournaments'] as $section) {
        $this->get('/admin/'.$section)->assertInertia(fn (Assert $page) => $page->component('admin/competitions')->where('section', $section));
    }
    $this->get('/technician/results')->assertForbidden();

    $this->actingAs(User::factory()->create())->get('/dashboard')->assertInertia(fn (Assert $page) => $page->where('isAdmin', false));
    $this->get('/technician/results')->assertInertia(fn (Assert $page) => $page->component('tournament/technician-history')->has('results', 0));
    $this->get('/admin/rules')->assertForbidden();
});
