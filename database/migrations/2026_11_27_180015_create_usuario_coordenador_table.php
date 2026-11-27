<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('usuario_coordenador', function (Blueprint $table) {
            $table->id('id_coordenador');
            $table->foreignId('id_usuario')->unique()->constrained('usuarios', 'id_usuario');

            $table->foreignId('id_curso')->nullable()->constrained('cursos', 'id_curso');
            $table->foreignId('id_etec')->constrained('etecs', 'id_etec');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('usuario_coordenador');
    }
};
