<?php

namespace Database\Seeders;

use App\Models\Usuario;
use App\Models\UsuarioCoordenador;
use App\Models\Cargo;
use App\Models\Etec;
use App\Models\Ano;
use App\Models\Periodo;
use App\Models\Curso;
use App\Models\Classe;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $cargoCoord = Cargo::firstOrCreate(['descritivo' => 'Coordenador']);
        Cargo::firstOrCreate(['descritivo' => 'Aluno']);
        $etec = Etec::firstOrCreate(['descritivo' => 'ETEC Exemplo']);
        $ano     = Ano::firstOrCreate(['descritivo' => 'Primeiro Ano']);
        $periodo = Periodo::firstOrCreate(['descritivo' => 'Manhã']);
        $curso   = Curso::firstOrCreate(['descritivo' => 'Desenvolvimento de Sistemas']);

        Classe::firstOrCreate([
            'id_ano' => $ano->id_ano,
            'id_curso' => $curso->id_curso,
            'id_periodo' => $periodo->id_periodo,
            'id_etec' => $etec->id_etec,
        ]);

        $usuario = Usuario::create([
            'email' => 'geral@cps.sp.gov.br',
            'senha' => 'password',
            'data_criacao' => now(),
            'id_cargo' => $cargoCoord->id_cargo,
        ]);

        UsuarioCoordenador::create([
            'id_usuario' => $usuario->id_usuario,
            'id_curso' => null, // null = coordenador geral
            'id_etec' => $etec->id_etec,
        ]);
    }
}
