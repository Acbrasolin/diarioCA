<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('reclamacoes', function (Blueprint $table) {
            $table->string('arquivo')->nullable()->after('resposta');
        });

        foreach (['Documentos e declarações', 'Secretaria'] as $categoria) {
            $existe = DB::table('categorias_reclamacoes')->where('descritivo', $categoria)->exists();

            if (! $existe) {
                DB::table('categorias_reclamacoes')->insert(['descritivo' => $categoria]);
            }
        }
    }

    public function down(): void
    {
        Schema::table('reclamacoes', function (Blueprint $table) {
            $table->dropColumn('arquivo');
        });
    }
};
