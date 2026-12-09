<?php

namespace Database\Seeders;

use App\Models\Ano;
use App\Models\Aula;
use App\Models\AulaSemana;
use App\Models\Cargo;
use App\Models\CategoriaReclamacao;
use App\Models\Classe;
use App\Models\Curso;
use App\Models\DiaSemana;
use App\Models\Etec;
use App\Models\Materia;
use App\Models\Periodo;
use App\Models\Sala;
use App\Models\Status;
use Illuminate\Database\Seeder;

class CatalogosSeeder extends Seeder
{
    public function run(): void
    {
        foreach (['Primeiro Ano', 'Segundo Ano', 'Terceiro Ano'] as $descritivo) {
            Ano::firstOrCreate(['descritivo' => $descritivo]);
        }

        foreach (['Desenvolvimento de Sistemas', 'Gastronomia', 'Turismo'] as $descritivo) {
            Curso::firstOrCreate(['descritivo' => $descritivo]);
        }

        foreach (['Manhã', 'Tarde'] as $descritivo) {
            Periodo::firstOrCreate(['descritivo' => $descritivo]);
        }

        $etecCamargo = Etec::firstOrCreate(['descritivo' => 'Etec Professor Camargo Aranha']);
        $etecSaoMateus = Etec::firstOrCreate(['descritivo' => 'Etec São Mateus']);

        $primeiroAno = Ano::where('descritivo', 'Primeiro Ano')->first();
        $segundoAno = Ano::where('descritivo', 'Segundo Ano')->first();
        $terceiroAno = Ano::where('descritivo', 'Terceiro Ano')->first();

        $ds = Curso::where('descritivo', 'Desenvolvimento de Sistemas')->first();
        $gastronomia = Curso::where('descritivo', 'Gastronomia')->first();
        $turismo = Curso::where('descritivo', 'Turismo')->first();

        $manha = Periodo::where('descritivo', 'Manhã')->first();
        $tarde = Periodo::where('descritivo', 'Tarde')->first();

        $classe1 = Classe::firstOrCreate([
            'id_ano' => $terceiroAno->id_ano,
            'id_curso' => $ds->id_curso,
            'id_periodo' => $manha->id_periodo,
            'id_etec' => $etecCamargo->id_etec,
        ]);

        Classe::firstOrCreate([
            'id_ano' => $segundoAno->id_ano,
            'id_curso' => $gastronomia->id_curso,
            'id_periodo' => $manha->id_periodo,
            'id_etec' => $etecSaoMateus->id_etec,
        ]);

        Classe::firstOrCreate([
            'id_ano' => $primeiroAno->id_ano,
            'id_curso' => $turismo->id_curso,
            'id_periodo' => $tarde->id_periodo,
            'id_etec' => $etecSaoMateus->id_etec,
        ]);

        $matematica = Materia::firstOrCreate(['descritivo' => 'Matemática', 'id_curso' => null]);
        $pw = Materia::firstOrCreate(['descritivo' => 'Programação Web', 'id_curso' => $ds->id_curso]);
        $portugues = Materia::firstOrCreate(['descritivo' => 'Português', 'id_curso' => null]);
        $bd = Materia::firstOrCreate(['descritivo' => 'Banco de Dados', 'id_curso' => $ds->id_curso]);

        $dias = [
            'Segunda-Feira',
            'Terça-Feira',
            'Quarta-Feira',
            'Quinta-Feira',
            'Sexta-Feira',
        ];
        foreach ($dias as $dia) {
            DiaSemana::firstOrCreate(['descritivo' => $dia]);
        }

        $quarta = DiaSemana::where('descritivo', 'Quarta-Feira')->first();
        $aulaQuarta = Aula::firstOrCreate([
            'primeira_aula' => $matematica->id_materia,
            'segunda_aula' => $matematica->id_materia,
            'terceira_aula' => $portugues->id_materia,
            'quarta_aula' => $portugues->id_materia,
            'quinta_aula' => $bd->id_materia,
            'sexta_aula' => $pw->id_materia,
        ]);

        AulaSemana::firstOrCreate(
            [
                'id_dia_semana' => $quarta->id_dia_semana,
                'id_classe' => $classe1->id_classe,
            ],
            [
                'id_aula' => $aulaQuarta->id_aula,
            ]
        );

        Cargo::firstOrCreate(['id_cargo' => Cargo::COORDENADOR], ['descritivo' => 'Coordenador']);
        Cargo::firstOrCreate(['id_cargo' => Cargo::ALUNO], ['descritivo' => 'Aluno']);

        $statusList = [
            Status::PENDENTE => 'Pendente',
            Status::APROVADO => 'Aprovado',
            Status::RECUSADO => 'Recusado',
            Status::CANCELADO => 'Cancelado',
            Status::CONCLUIDO => 'Concluído',
        ];
        foreach ($statusList as $id => $descritivo) {
            Status::firstOrCreate(['id_status' => $id], ['descritivo' => $descritivo]);
        }

        Sala::firstOrCreate(['descritivo' => 'Laboratório de Informática', 'id_etec' => $etecCamargo->id_etec]);
        Sala::firstOrCreate(['descritivo' => 'Sala de Reuniões', 'id_etec' => $etecCamargo->id_etec]);
        Sala::firstOrCreate(['descritivo' => 'Auditório', 'id_etec' => $etecSaoMateus->id_etec]);

        foreach (['Aulas', 'Comportamento', 'Infraestrutura'] as $categoria) {
            CategoriaReclamacao::firstOrCreate(['descritivo' => $categoria]);
        }
    }
}
