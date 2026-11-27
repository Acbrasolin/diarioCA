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
            foreach (['primeira', 'segunda', 'terceira', 'quarta', 'quinta', 'sexta'] as $ordem) {
                $table->foreignId("{$ordem}_aula")->constrained('materias', 'id_materia');
            }
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('aulas');
    }
};
