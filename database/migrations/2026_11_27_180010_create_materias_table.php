<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('materias', function (Blueprint $table) {
            $table->id('id_materia');
            $table->string('descritivo', 40);
            $table->foreignId('id_curso')->nullable()->constrained('cursos', 'id_curso');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('materias');
    }
};
