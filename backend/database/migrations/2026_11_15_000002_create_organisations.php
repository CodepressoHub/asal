<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('organisations', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('plan')->default('free'); // see config/plans.php
            $table->timestamps();
        });

        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('organisation_id')->nullable()->after('id')->constrained()->nullOnDelete();
        });

        Schema::table('documents', function (Blueprint $table) {
            $table->foreignId('organisation_id')->nullable()->after('id')->constrained()->nullOnDelete();
        });

        // Existing installs: everything so far belongs to one organisation.
        if (DB::table('users')->exists()) {
            $id = DB::table('organisations')->insertGetId([
                'name' => 'Default organisation',
                'slug' => 'default',
                'plan' => 'team',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            DB::table('users')->update(['organisation_id' => $id]);
            DB::table('documents')->update(['organisation_id' => $id]);
        }
    }

    public function down(): void
    {
        Schema::table('documents', fn (Blueprint $table) => $table->dropConstrainedForeignId('organisation_id'));
        Schema::table('users', fn (Blueprint $table) => $table->dropConstrainedForeignId('organisation_id'));
        Schema::dropIfExists('organisations');
    }
};
