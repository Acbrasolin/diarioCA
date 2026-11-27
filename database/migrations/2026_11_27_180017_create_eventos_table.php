<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('eventos', function (Blueprint $table) {
            $table->id('id_evento');
            $table->string('titulo', 100);
            $table->text('descricao');
            $table->date('data_evento');
            $table->time('hora_inicio');
            $table->time('hora_fim');

            $table->foreignId('id_classe')->nullable()->constrained('classes', 'id_classe');
            $table->foreignId('id_sala')->nullable()->constrained('salas', 'id_sala');
            $table->foreignId('id_usuario_criador')->constrained('usuarios', 'id_usuario');
            $table->foreignId('id_coordenador')->nullable()->constrained('usuario_coordenador', 'id_coordenador');
            $table->boolean('letivo')->default(false);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('eventos');
    }
};
