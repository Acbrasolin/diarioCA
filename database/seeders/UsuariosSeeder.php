<?php

namespace Database\Seeders;

use App\Models\Cargo;
use App\Models\Classe;
use App\Models\Curso;
use App\Models\Etec;
use App\Models\Usuario;
use App\Models\UsuarioAluno;
use App\Models\UsuarioCoordenador;
use Illuminate\Database\Seeder;

class UsuariosSeeder extends Seeder
{
    public function run(): void
    {
        $etecCamargo = Etec::where('descritivo', 'Etec Professor Camargo Aranha')->first();
        $cursoDs = Curso::where('sigla', 'DS')->first();
        $cursoGastronomia = Curso::where('sigla', 'GAST')->first();

        $classes = Classe::orderBy('id_classe')->get();
        $classe1 = $classes[0];
        $classe2 = $classes[1] ?? $classe1;

        // Coordenador de curso (Etec Camargo Aranha - DS)
        $userCoord1 = Usuario::firstOrCreate(
            ['email' => 'coordenador@cps.sp.gov.br'],
            [
                'senha' => '123456',
                'data_criacao' => '2026-01-10 08:00:00',
                'id_cargo' => Cargo::COORDENADOR,
            ]
        );
        UsuarioCoordenador::firstOrCreate(
            ['id_usuario' => $userCoord1->id_usuario],
            [
                'id_curso' => $cursoDs->id_curso,
                'id_etec' => $etecCamargo->id_etec,
            ]
        );

        // Coordenador geral (Etec Camargo Aranha)
        $userGeral = Usuario::firstOrCreate(
            ['email' => 'geral@cps.sp.gov.br'],
            [
                'senha' => 'password',
                'data_criacao' => '2026-01-10 07:30:00',
                'id_cargo' => Cargo::COORDENADOR,
            ]
        );
        UsuarioCoordenador::firstOrCreate(
            ['id_usuario' => $userGeral->id_usuario],
            [
                'id_curso' => null,
                'id_etec' => $etecCamargo->id_etec,
            ]
        );

        // Coordenador de curso (Etec Camargo Aranha - Gastronomia)
        $userCoord2 = Usuario::firstOrCreate(
            ['email' => 'coordenador2@cps.sp.gov.br'],
            [
                'senha' => '123456',
                'data_criacao' => '2026-01-11 08:00:00',
                'id_cargo' => Cargo::COORDENADOR,
            ]
        );
        UsuarioCoordenador::firstOrCreate(
            ['id_usuario' => $userCoord2->id_usuario],
            [
                'id_curso' => $cursoGastronomia->id_curso,
                'id_etec' => $etecCamargo->id_etec,
            ]
        );

        // Alunos
        $alunos = [
            [
                'email' => 'aluno1@aluno.cps.sp.gov.br',
                'rm' => '1234567',
                'id_classe' => $classe1->id_classe,
                'pode_publicar' => true,
                'data_criacao' => '2026-01-10 08:30:00',
            ],
            [
                'email' => 'aluno2@aluno.cps.sp.gov.br',
                'rm' => '7654321',
                'id_classe' => $classe1->id_classe,
                'pode_publicar' => false,
                'data_criacao' => '2026-01-10 09:00:00',
            ],
            [
                'email' => 'aluno3@aluno.cps.sp.gov.br',
                'rm' => '4567891',
                'id_classe' => $classe2->id_classe,
                'pode_publicar' => false,
                'data_criacao' => '2026-01-11 09:00:00',
            ],
        ];

        foreach ($alunos as $dados) {
            $usuario = Usuario::firstOrCreate(
                ['email' => $dados['email']],
                [
                    'senha' => '123456',
                    'data_criacao' => $dados['data_criacao'],
                    'id_cargo' => Cargo::ALUNO,
                ]
            );

            UsuarioAluno::firstOrCreate(
                ['id_usuario' => $usuario->id_usuario],
                [
                    'rm' => $dados['rm'],
                    'id_classe' => $dados['id_classe'],
                    'pode_publicar' => $dados['pode_publicar'],
                ]
            );
        }
    }
}
