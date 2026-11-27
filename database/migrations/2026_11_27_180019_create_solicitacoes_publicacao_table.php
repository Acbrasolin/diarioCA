<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('solicitacoes_publicacao', function (Blueprint $table) {
            $table->id('id_solicitacao');
            $table->foreignId('id_aluno')->constrained('usuario_aluno', 'id_aluno');
            $table->foreignId('id_coordenador')->constrained('usuario_coordenador', 'id_coordenador');
            $table->foreignId('id_status')->constrained('status', 'id_status');
            $table->timestamp('data_solicitacao')->useCurrent();
            $table->timestamp('data_resposta')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('solicitacoes_publicacao');
    }
};
