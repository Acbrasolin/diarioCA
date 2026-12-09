<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('cursos', function (Blueprint $table) {
            $table->string('sigla', 10)->nullable()->unique()->after('id_curso');
            $table->string('descritivo', 120)->change();
        });
    }

    public function down(): void
    {
        Schema::table('cursos', function (Blueprint $table) {
            $table->dropUnique(['sigla']);
            $table->dropColumn('sigla');
            $table->string('descritivo', 40)->change();
        });
    }
};
