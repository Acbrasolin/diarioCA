<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reclamacoes', function (Blueprint $table) {
            $table->id('id_reclamacao');
            $table->foreignId('id_usuario')->constrained('usuarios', 'id_usuario');
            $table->foreignId('id_categoria')->constrained('categorias_reclamacoes', 'id_categoria');
            $table->foreignId('id_coordenador')->nullable()->constrained('usuario_coordenador', 'id_coordenador');
            $table->text('descricao');
            $table->text('resposta')->nullable();
            $table->timestamp('data_criacao')->useCurrent();
            $table->foreignId('id_status')->constrained('status', 'id_status');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reclamacoes');
    }
};
