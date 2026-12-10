<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('usuario_aluno', function (Blueprint $table) {
            $table->boolean('representante')->default(false)->after('pode_publicar');
        });

        Schema::create('calendario_eventos', function (Blueprint $table) {
            $table->id('id_calendario_evento');
            $table->string('titulo', 120);
            $table->text('descricao')->nullable();
            $table->date('data_evento');
            $table->time('hora_inicio')->nullable();
            $table->time('hora_fim')->nullable();
            $table->enum('tipo', ['pessoal', 'turma'])->default('pessoal');
            $table->foreignId('id_usuario')->constrained('usuarios', 'id_usuario')->cascadeOnDelete();
            $table->foreignId('id_classe')->nullable()->constrained('classes', 'id_classe')->cascadeOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('calendario_eventos');

        Schema::table('usuario_aluno', function (Blueprint $table) {
            $table->dropColumn('representante');
        });
    }
};

