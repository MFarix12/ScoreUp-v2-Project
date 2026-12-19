<?php

use App\Http\Controllers\AnnouncementController;
use App\Http\Controllers\CompetitionRuleController;
use App\Http\Controllers\GamesEditionController;
use App\Http\Controllers\ScoreUpHomeController;
use App\Http\Controllers\StaffDashboardController;
use App\Http\Controllers\TeamController;
use Illuminate\Support\Facades\Route;

Route::get('/', ScoreUpHomeController::class)->name('home');

Route::get('/announcements', [AnnouncementController::class, 'published'])->name('announcements');
Route::get('/rules', [CompetitionRuleController::class, 'published'])->name('rules');

Route::middleware(['auth', 'verified'])->group(function (): void {
    Route::get('/dashboard', [StaffDashboardController::class, 'show'])->name('dashboard');

    Route::prefix('admin')->name('admin.')->middleware('can:manage-scoreup')->group(function (): void {
        Route::resource('rules', CompetitionRuleController::class)->only(['index', 'store', 'update', 'destroy']);
        Route::resource('announcements', AnnouncementController::class)->only(['index', 'store', 'update', 'destroy']);
        Route::resource('editions', GamesEditionController::class)->only(['index', 'store', 'update']);
        Route::resource('teams', TeamController::class)->only(['index', 'store', 'update']);
    });
});

require __DIR__.'/settings.php';
require __DIR__.'/tournaments.php';
