<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->string('role', 32)->default('sports_technician');
        });

        Schema::create('games_editions', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->string('name');
            $table->unsignedSmallInteger('year');
            $table->date('start_date');
            $table->date('end_date');
            $table->string('status', 32)->default('draft');
            $table->boolean('is_active')->default(false);
            $table->boolean('is_public')->default(false);
            $table->unsignedTinyInteger('active_slot')->virtualAs('CASE WHEN is_active THEN 1 ELSE NULL END')->unique();
            $table->timestamps();
        });

        Schema::create('teams', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('games_edition_id')->constrained()->restrictOnDelete();
            $table->string('name');
            $table->string('short_name')->nullable();
            $table->string('code', 32);
            $table->text('description')->nullable();
            $table->string('status', 32)->default('active');
            $table->string('logo_path')->nullable();
            $table->timestamps();
            $table->unique(['games_edition_id', 'code']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('teams');
        Schema::dropIfExists('games_editions');
        Schema::table('users', function (Blueprint $table): void {
            $table->dropColumn('role');
        });
    }
};
