<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sports', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('games_edition_id')->constrained()->restrictOnDelete();
            $table->string('name');
            $table->string('code', 32);
            $table->unique(['games_edition_id', 'code']);
        });

        Schema::create('venues', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('games_edition_id')->constrained()->restrictOnDelete();
            $table->string('name');
            $table->unique(['games_edition_id', 'name']);
        });

        Schema::create('venue_availability', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('venue_id')->constrained()->cascadeOnDelete();
            $table->date('available_date');
            $table->time('start_time');
            $table->time('end_time');
            $table->string('availability_status', 16);
            $table->string('reason', 500)->nullable();
            $table->index(['venue_id', 'available_date']);
        });

        Schema::create('competitions', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('sport_id')->constrained()->restrictOnDelete();
            $table->string('name');
            $table->string('code', 32);
            $table->string('category')->nullable();
            $table->string('format', 32);
            $table->string('status', 32)->default('draft');
            $table->boolean('is_medal_event')->default(false);
            $table->boolean('has_third_place')->default(false);
            $table->unsignedSmallInteger('minimum_rest_minutes')->default(0);
            $table->boolean('allow_back_to_back')->default(true);
            $table->boolean('allow_same_day_multiple_matches')->default(true);
            $table->timestamps();
            $table->unique(['sport_id', 'code']);
        });

        Schema::create('competition_participants', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('competition_id')->constrained()->restrictOnDelete();
            $table->foreignUuid('team_id')->constrained()->restrictOnDelete();
            $table->unsignedSmallInteger('seed_number');
            $table->char('group_code', 1)->nullable();
            $table->unsignedSmallInteger('tie_break_order')->nullable();
            $table->unique(['competition_id', 'team_id']);
            $table->unique(['competition_id', 'seed_number']);
        });

        Schema::create('matches', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('competition_id')->constrained()->restrictOnDelete();
            $table->string('match_code', 32);
            $table->string('stage', 16);
            $table->char('group_code', 1)->nullable();
            $table->unsignedSmallInteger('round_number');
            $table->unsignedSmallInteger('sequence_number');
            $table->foreignUuid('home_participant_id')->nullable()->constrained('competition_participants')->restrictOnDelete();
            $table->foreignUuid('away_participant_id')->nullable()->constrained('competition_participants')->restrictOnDelete();
            $table->unique(['competition_id', 'match_code']);
        });

        Schema::create('match_schedules', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('match_id')->constrained()->restrictOnDelete();
            $table->foreignUuid('venue_id')->constrained()->restrictOnDelete();
            $table->dateTime('scheduled_start');
            $table->dateTime('scheduled_end');
            $table->string('schedule_status', 16);
            $table->boolean('is_current')->default(true);
            $table->boolean('is_published')->default(false);
            $table->dateTime('published_at')->nullable();
            $table->unsignedTinyInteger('current_slot')->virtualAs('CASE WHEN is_current THEN 1 ELSE NULL END');
            $table->string('reason', 500)->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('created_at');
            $table->unique(['match_id', 'current_slot']);
            $table->index(['venue_id', 'is_current', 'scheduled_start']);
        });

        Schema::create('match_results', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('match_id')->constrained()->restrictOnDelete();
            $table->foreignUuid('home_participant_id')->constrained('competition_participants')->restrictOnDelete();
            $table->foreignUuid('away_participant_id')->constrained('competition_participants')->restrictOnDelete();
            $table->foreignUuid('winner_participant_id')->nullable()->constrained('competition_participants')->restrictOnDelete();
            $table->unsignedInteger('home_score');
            $table->unsignedInteger('away_score');
            $table->string('result_status', 24);
            $table->unsignedTinyInteger('active_slot')->virtualAs("CASE WHEN result_status IN ('pending_validation', 'official') THEN 1 ELSE NULL END");
            $table->text('notes')->nullable();
            $table->text('review_reason')->nullable();
            $table->foreignId('submitted_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('submitted_at');
            $table->dateTime('reviewed_at')->nullable();
            $table->dateTime('official_at')->nullable();
            $table->foreignUuid('supersedes_id')->nullable()->constrained('match_results')->restrictOnDelete();
            $table->unique(['match_id', 'active_slot']);
        });

        Schema::create('competition_placements', function (Blueprint $table): void {
            $table->foreignUuid('competition_id')->constrained()->restrictOnDelete();
            $table->unsignedTinyInteger('position');
            $table->foreignUuid('competition_participant_id')->constrained()->restrictOnDelete();
            $table->foreignUuid('source_result_id')->constrained('match_results')->restrictOnDelete();
            $table->primary(['competition_id', 'position']);
            $table->unique(['competition_id', 'competition_participant_id'], 'placements_competition_participant_unique');
        });

        Schema::create('technician_assignments', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('games_edition_id')->constrained()->restrictOnDelete();
            $table->foreignUuid('sport_id')->nullable()->constrained()->restrictOnDelete();
            $table->foreignUuid('competition_id')->nullable()->constrained()->restrictOnDelete();
            $table->uuid('scope_id');
            $table->boolean('can_enter_results')->default(true);
            $table->boolean('can_submit_results')->default(true);
            $table->boolean('can_manage_schedule')->default(false);
            $table->timestamps();
            $table->unique(['user_id', 'scope_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('technician_assignments');
        Schema::dropIfExists('competition_placements');
        Schema::dropIfExists('match_results');
        Schema::dropIfExists('match_schedules');
        Schema::dropIfExists('matches');
        Schema::dropIfExists('competition_participants');
        Schema::dropIfExists('competitions');
        Schema::dropIfExists('venue_availability');
        Schema::dropIfExists('venues');
        Schema::dropIfExists('sports');
    }
};
