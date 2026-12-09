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
use App\Models\Evento;
use App\Models\InscricaoEvento;
use App\Models\Materia;
use App\Models\Notificacao;
use App\Models\Periodo;
use App\Models\Sala;
use App\Models\SolicitacaoEvento;
use App\Models\Status;
use App\Models\Usuario;
use App\Models\UsuarioAluno;
use App\Models\UsuarioCoordenador;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $ano2 = Ano::firstOrCreate(['descritivo' => '2º']);
        $curso = Curso::firstOrCreate(['descritivo' => 'A - Desenvolvimento de Sistemas']);
        $periodo = Periodo::firstOrCreate(['descritivo' => 'Manhã']);
        $etec = Etec::firstOrCreate(['descritivo' => 'Colégio de Aplicação']);

        $statusPendente = Status::firstOrCreate(['descritivo' => 'Pendente']);
        $statusAprovado = Status::firstOrCreate(['descritivo' => 'Aprovado']);
        Status::firstOrCreate(['descritivo' => 'Rejeitado']);

        $cargoAluno = Cargo::firstOrCreate(['descritivo' => 'Aluno']);
        $cargoCoord = Cargo::firstOrCreate(['descritivo' => 'Coordenador']);

        $classe = Classe::firstOrCreate([
            'id_ano' => $ano2->id_ano,
            'id_curso' => $curso->id_curso,
            'id_periodo' => $periodo->id_periodo,
            'id_etec' => $etec->id_etec,
        ]);

        $coordUser = Usuario::firstOrCreate(
            ['email' => 'coordenacao@etec.sp.gov.br'],
            [
                'senha' => Hash::make('123456'),
                'id_cargo' => $cargoCoord->id_cargo,
            ],
        );

        $coord = UsuarioCoordenador::firstOrCreate(
            ['id_usuario' => $coordUser->id_usuario],
            [
                'id_curso' => $curso->id_curso,
                'id_etec' => $etec->id_etec,
            ],
        );

        $alunoUser = Usuario::firstOrCreate(
            ['email' => 'sophia.lima@etec.sp.gov.br'],
            [
                'senha' => Hash::make('123456'),
                'id_cargo' => $cargoAluno->id_cargo,
            ],
        );

        $aluno = UsuarioAluno::firstOrCreate(
            ['id_usuario' => $alunoUser->id_usuario],
            [
                'rm' => '2026001',
                'id_classe' => $classe->id_classe,
                'pode_publicar' => false,
            ],
        );

        $lab = Sala::firstOrCreate(['descritivo' => 'Laboratório de Ciências', 'id_etec' => $etec->id_etec]);
        $audit = Sala::firstOrCreate(['descritivo' => 'Auditório', 'id_etec' => $etec->id_etec]);
        $bib = Sala::firstOrCreate(['descritivo' => 'Biblioteca', 'id_etec' => $etec->id_etec]);
        Sala::firstOrCreate(['descritivo' => 'Sala de Estudos', 'id_etec' => $etec->id_etec]);

        $dias = [
            1 => 'Segunda-feira',
            2 => 'Terça-feira',
            3 => 'Quarta-feira',
            4 => 'Quinta-feira',
            5 => 'Sexta-feira',
        ];
        foreach ($dias as $nome) {
            DiaSemana::firstOrCreate(['descritivo' => $nome]);
        }

        $materias = collect([
            'Matemática',
            'Português',
            'Biologia',
            'Programação Mobile',
            'Banco de Dados',
            'História',
        ])->map(fn (string $nome) => Materia::firstOrCreate([
            'descritivo' => $nome,
            'id_curso' => $curso->id_curso,
        ]));

        if (AulaSemana::count() === 0) {
            $aula = Aula::create([
                'primeira_aula' => $materias[0]->id_materia,
                'segunda_aula' => $materias[1]->id_materia,
                'terceira_aula' => $materias[2]->id_materia,
                'quarta_aula' => $materias[3]->id_materia,
                'quinta_aula' => $materias[4]->id_materia,
                'sexta_aula' => $materias[5]->id_materia,
            ]);

            foreach (DiaSemana::all() as $dia) {
                AulaSemana::create([
                    'id_aula' => $aula->id_aula,
                    'id_dia_semana' => $dia->id_dia_semana,
                    'id_classe' => $classe->id_classe,
                ]);
            }
        }

        if (Evento::count() === 0) {
            Evento::create([
                'titulo' => 'Inscrições para a Feira de Ciências abertas!',
                'descricao' => 'Monte sua equipe e inscreva seu projeto até o dia 20 de novembro.',
                'data_evento' => now()->addDays(5)->toDateString(),
                'hora_inicio' => '09:00:00',
                'hora_fim' => '12:00:00',
                'id_classe' => null,
                'id_sala' => $audit->id_sala,
                'id_usuario_criador' => $coordUser->id_usuario,
                'id_coordenador' => $coord->id_coordenador,
                'letivo' => false,
            ]);

            $mostra = Evento::create([
                'titulo' => 'Mostra cultural: vozes e ideias',
                'descricao' => 'Uma tarde para compartilhar talentos, projetos e histórias da nossa comunidade.',
                'data_evento' => now()->addDays(8)->toDateString(),
                'hora_inicio' => '14:00:00',
                'hora_fim' => '17:00:00',
                'id_classe' => null,
                'id_sala' => $audit->id_sala,
                'id_usuario_criador' => $coordUser->id_usuario,
                'id_coordenador' => $coord->id_coordenador,
                'letivo' => true,
            ]);

            $revisao = Evento::create([
                'titulo' => 'Revisão colaborativa de Matemática',
                'descricao' => 'Vamos revisar os principais conteúdos antes da avaliação. Traga suas dúvidas!',
                'data_evento' => now()->addDays(2)->toDateString(),
                'hora_inicio' => '13:30:00',
                'hora_fim' => '15:00:00',
                'id_classe' => $classe->id_classe,
                'id_sala' => $bib->id_sala,
                'id_usuario_criador' => $coordUser->id_usuario,
                'id_coordenador' => $coord->id_coordenador,
                'letivo' => true,
            ]);

            InscricaoEvento::firstOrCreate([
                'id_evento' => $revisao->id_evento,
                'id_aluno' => $aluno->id_aluno,
            ], [
                'id_status' => $statusAprovado->id_status,
            ]);

            SolicitacaoEvento::create([
                'id_aluno' => $aluno->id_aluno,
                'titulo' => 'Ensaio de Biologia',
                'descricao' => 'Preparação da apresentação do grupo de Biologia.',
                'data_evento' => now()->toDateString(),
                'hora_inicio' => '15:00:00',
                'hora_fim' => '16:30:00',
                'id_classe' => $classe->id_classe,
                'id_sala' => $lab->id_sala,
                'id_coordenador' => $coord->id_coordenador,
                'id_status' => $statusAprovado->id_status,
            ]);

            Notificacao::create([
                'id_usuario' => $alunoUser->id_usuario,
                'titulo' => 'Reserva confirmada',
                'mensagem' => 'Sua reserva do Laboratório de Ciências foi aprovada para hoje das 15:00 às 16:30.',
                'visualizada' => false,
            ]);
        }

        foreach (['Infraestrutura', 'Dúvida Acadêmica', 'Eventos e Espaços', 'Outros'] as $cat) {
            CategoriaReclamacao::firstOrCreate(['descritivo' => $cat]);
        }
    }
}
