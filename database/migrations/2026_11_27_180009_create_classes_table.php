<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('classes', function (Blueprint $table) {
            $table->id('id_classe');
            $table->foreignId('id_ano')->constrained('anos', 'id_ano');
            $table->foreignId('id_curso')->constrained('cursos', 'id_curso');
            $table->foreignId('id_periodo')->constrained('periodos', 'id_periodo');
            $table->foreignId('id_etec')->constrained('etecs', 'id_etec');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('classes');
    }
};
