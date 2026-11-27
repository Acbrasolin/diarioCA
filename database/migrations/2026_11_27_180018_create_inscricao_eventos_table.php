<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('inscricao_eventos', function (Blueprint $table) {
            $table->id('id_inscricao');
            $table->foreignId('id_evento')->constrained('eventos', 'id_evento');
            $table->foreignId('id_aluno')->constrained('usuario_aluno', 'id_aluno');
            $table->timestamp('data_inscricao')->useCurrent();
            $table->foreignId('id_status')->constrained('status', 'id_status');

            // evita inscrição duplicada
            $table->unique(['id_evento', 'id_aluno']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('inscricao_eventos');
    }
};
