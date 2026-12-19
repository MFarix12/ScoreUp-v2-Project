<?php

use App\Http\Controllers\CompetitionAdminController;
use App\Http\Controllers\PublicCompetitionController;
use App\Http\Controllers\StaffDashboardController;
use App\Http\Controllers\TournamentController;
use Illuminate\Support\Facades\Route;

foreach (['matches', 'fixtures', 'schedule', 'bracket', 'results'] as $view) {
    Route::get('/'.$view, [PublicCompetitionController::class, 'matches'])->name('public.'.$view);
}
Route::get('/leaderboard', [PublicCompetitionController::class, 'leaderboard'])->name('public.leaderboard');
Route::get('/standings', [PublicCompetitionController::class, 'leaderboard'])->name('public.standings');

Route::middleware(['auth', 'verified'])->group(function (): void {
    Route::get('/technician', [StaffDashboardController::class, 'show'])->name('technician.dashboard');
    Route::get('/technician/results', [StaffDashboardController::class, 'technicianHistory'])->name('technician.results');
    Route::get('/technician/matches', [TournamentController::class, 'staffIndex'])->name('technician.matches');

    Route::prefix('competitions/{competition}')->whereUuid('competition')->group(function (): void {
        Route::get('/manage', [TournamentController::class, 'staff'])->name('competition.staff');
        Route::put('/fixtures/{match}/schedule', [TournamentController::class, 'schedule'])->whereUuid('match');
        Route::post('/fixtures/{match}/results', [TournamentController::class, 'submit'])->whereUuid('match');
    });

    Route::prefix('admin')->middleware('can:manage-scoreup')->group(function (): void {
        Route::redirect('/', '/dashboard');
        Route::get('/competitions', [CompetitionAdminController::class, 'index'])->name('admin.competitions.index');
        Route::post('/competitions', [CompetitionAdminController::class, 'store'])->name('admin.competitions.store');
        Route::get('/sports', [CompetitionAdminController::class, 'index'])->name('admin.sports.index');
        Route::post('/sports', [CompetitionAdminController::class, 'sport'])->name('admin.sports.store');
        Route::get('/venues', [CompetitionAdminController::class, 'index'])->name('admin.venues.index');
        Route::post('/venues', [CompetitionAdminController::class, 'venue'])->name('admin.venues.store');
        Route::post('/venues/{venue}/availability', [CompetitionAdminController::class, 'availability'])->whereUuid('venue');
        Route::delete('/venue-availability/{period}', [CompetitionAdminController::class, 'removeAvailability'])->whereUuid('period');

        Route::get('/tournaments', [CompetitionAdminController::class, 'index'])->name('admin.tournaments.index');
        Route::get('/participants', [CompetitionAdminController::class, 'index'])->name('admin.participants.index');
        Route::redirect('/users', '/admin/technician-assignments');
        Route::get('/tournaments/{competition}', fn (string $competition) => to_route('competition.staff', $competition))->whereUuid('competition');
        foreach (['matches', 'results', 'standings'] as $view) {
            Route::get('/'.$view, [TournamentController::class, 'staffIndex'])->name('admin.'.$view);
        }
        Route::get('/medals', [TournamentController::class, 'medals'])->name('admin.medals');
        Route::get('/technician-assignments', [CompetitionAdminController::class, 'assignments'])->name('admin.assignments.index');
        Route::post('/technician-assignments', [CompetitionAdminController::class, 'assign'])->name('admin.assignments.store');
        Route::delete('/technician-assignments/{assignment}', [CompetitionAdminController::class, 'revoke'])->whereUuid('assignment');

        Route::prefix('competitions/{competition}')->whereUuid('competition')->group(function (): void {
            Route::patch('/', [CompetitionAdminController::class, 'update']);
            Route::post('/participants', [CompetitionAdminController::class, 'addParticipant']);
            Route::delete('/participants/{participant}', [CompetitionAdminController::class, 'removeParticipant'])->whereUuid('participant');
            Route::post('/generate', [TournamentController::class, 'generate']);
            Route::post('/groups/{group}/tie-break', [TournamentController::class, 'tieBreak'])->whereIn('group', ['A', 'B']);
            Route::prefix('fixtures/{match}/results/{result}')->whereUuid(['match', 'result'])->group(function (): void {
                Route::post('/review', [TournamentController::class, 'review']);
                Route::post('/correct', [TournamentController::class, 'correct']);
            });
        });
    });
});
