<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('usuario_aluno', function (Blueprint $table) {
            $table->id('id_aluno');
            $table->string('rm', 40)->unique();
            $table->foreignId('id_usuario')->unique()->constrained('usuarios', 'id_usuario');
            $table->foreignId('id_classe')->constrained('classes', 'id_classe');
            $table->boolean('pode_publicar')->default(false);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('usuario_aluno');
    }
};
