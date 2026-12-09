<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('aulas', function (Blueprint $table) {
            $table->id('id_aula');
            $table->foreignId('primeira_aula')->constrained('materias', 'id_materia');
            $table->foreignId('segunda_aula')->constrained('materias', 'id_materia');
            $table->foreignId('terceira_aula')->constrained('materias', 'id_materia');
            $table->foreignId('quarta_aula')->constrained('materias', 'id_materia');
            $table->foreignId('quinta_aula')->constrained('materias', 'id_materia');
            $table->foreignId('sexta_aula')->constrained('materias', 'id_materia');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('aulas');
    }
};
