<?php

namespace Database\Seeders;

use App\Models\Curso;
use Illuminate\Database\Seeder;

class CursosSeeder extends Seeder
{
    /**
     * Catálogo de cursos da ETEC Professor Camargo Aranha.
     * A sigla é a chave estável usada para sincronizar o catálogo.
     *
     * @var array<int, array{sigla: string, descritivo: string}>
     */
    private const CURSOS = [
        ['sigla' => 'ADM', 'descritivo' => 'Administração'],
        ['sigla' => 'CONT', 'descritivo' => 'Contabilidade'],
        ['sigla' => 'DS', 'descritivo' => 'Desenvolvimento de Sistemas'],
        ['sigla' => 'EVEN', 'descritivo' => 'Eventos'],
        ['sigla' => 'FIN', 'descritivo' => 'Finanças'],
        ['sigla' => 'GAST', 'descritivo' => 'Gastronomia'],
        ['sigla' => 'GB', 'descritivo' => 'Gastronomia Brasileira'],
        ['sigla' => 'GT', 'descritivo' => 'Guia de Turismo'],
        ['sigla' => 'MKT', 'descritivo' => 'Marketing'],
        ['sigla' => 'ND', 'descritivo' => 'Nutrição e Dietética'],
        ['sigla' => 'PC', 'descritivo' => 'Panificação e Confeitaria'],
        ['sigla' => 'PUBL', 'descritivo' => 'Publicidade'],
        [
            'sigla' => 'SACQ',
            'descritivo' => 'Segurança do Alimento - Ênfase em Controle de Qualidade em Unidade de Alimentação e Nutrição',
        ],
        ['sigla' => 'SP', 'descritivo' => 'Serviços Públicos'],
    ];

    public function run(): void
    {
        foreach (self::CURSOS as $curso) {
            Curso::updateOrCreate(
                ['sigla' => $curso['sigla']],
                ['descritivo' => $curso['descritivo']]
            );
        }
    }
}
