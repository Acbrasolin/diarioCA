<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('aulas_semana', function (Blueprint $table) {
            $table->id('id_aulas_semana');
            $table->foreignId('id_aula')->constrained('aulas', 'id_aula');
            $table->foreignId('id_dia_semana')->constrained('dias_semana', 'id_dia_semana');
            $table->foreignId('id_classe')->constrained('classes', 'id_classe');

            $table->unique(['id_dia_semana', 'id_classe']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('aulas_semana');
    }
};
