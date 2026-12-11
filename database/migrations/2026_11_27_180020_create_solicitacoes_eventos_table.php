<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('solicitacoes_eventos', function (Blueprint $table) {
            $table->id('id_solicitacao_evento');
            $table->foreignId('id_aluno')->constrained('usuario_aluno', 'id_aluno');
            $table->string('titulo', 100);
            $table->text('descricao')->nullable();
            $table->date('data_evento');
            $table->time('hora_inicio')->nullable();
            $table->time('hora_fim')->nullable();
            $table->foreignId('id_classe')->nullable()->constrained('classes', 'id_classe');
            $table->foreignId('id_sala')->nullable()->constrained('salas', 'id_sala');
            $table->foreignId('id_coordenador')->nullable()->constrained('usuario_coordenador', 'id_coordenador');
            $table->foreignId('id_status')->constrained('status', 'id_status');
            $table->timestamp('data_solicitacao')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('solicitacoes_eventos');
    }
};
