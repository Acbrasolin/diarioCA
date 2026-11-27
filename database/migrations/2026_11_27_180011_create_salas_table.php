<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('salas', function (Blueprint $table) {
            $table->id('id_sala');
            $table->string('descritivo', 60);
            $table->foreignId('id_etec')->constrained('etecs', 'id_etec');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('salas');
    }
};
