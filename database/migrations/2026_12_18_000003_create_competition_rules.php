<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('competition_rules', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('games_edition_id')->constrained()->cascadeOnDelete();
            $table->foreignUuid('sport_id')->nullable()->constrained()->cascadeOnDelete();
            $table->foreignUuid('competition_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->text('content');
            $table->integer('sort_order')->default(0);
            $table->boolean('is_published')->default(false);
            $table->dateTime('published_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->index(['games_edition_id', 'is_published', 'sort_order'], 'rules_edition_public_order');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('competition_rules');
    }
};
