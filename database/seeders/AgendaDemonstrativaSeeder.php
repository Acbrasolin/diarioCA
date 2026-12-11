<?php

namespace Database\Seeders;

use App\Models\Aula;
use App\Models\AulaSemana;
use App\Models\Classe;
use App\Models\DiaSemana;
use App\Models\Evento;
use App\Models\Materia;
use App\Models\Sala;
use App\Models\Usuario;
use App\Models\UsuarioCoordenador;
use Illuminate\Database\Seeder;

/**
 * Deixa a agenda e a grade horária com dados demonstrativos do período letivo.
 */
class AgendaDemonstrativaSeeder extends Seeder
{
    public function run(): void
    {
        $classes = Classe::orderBy('id_classe')->get();
        $classe = $classes->first();

        if (! $classe) {
            return;
        }

        $coordenador = UsuarioCoordenador::with('usuario')
            ->where('id_etec', $classe->id_etec)
            ->orderByRaw('id_curso is null')
            ->first();

        if (! $coordenador) {
            return;
        }

        $materias = collect([
            'Matemática', 'Português', 'Programação Web', 'Banco de Dados',
            'Redes de Computadores', 'Projeto Integrador',
        ])->mapWithKeys(fn ($nome) => [
            $nome => Materia::firstOrCreate(['descritivo' => $nome, 'id_curso' => null]),
        ]);

        $grade = [
            'Segunda-Feira' => ['Matemática', 'Português', 'Programação Web', 'Banco de Dados', 'Redes de Computadores', 'Projeto Integrador'],
            'Terça-Feira' => ['Banco de Dados', 'Banco de Dados', 'Matemática', 'Programação Web', 'Projeto Integrador', 'Português'],
            'Quarta-Feira' => ['Programação Web', 'Programação Web', 'Redes de Computadores', 'Matemática', 'Português', 'Projeto Integrador'],
            'Quinta-Feira' => ['Redes de Computadores', 'Projeto Integrador', 'Matemática', 'Português', 'Banco de Dados', 'Programação Web'],
            'Sexta-Feira' => ['Português', 'Matemática', 'Projeto Integrador', 'Redes de Computadores', 'Programação Web', 'Banco de Dados'],
        ];

        foreach ($classes as $turma) {
            foreach ($grade as $diaNome => $aulas) {
                $dia = DiaSemana::where('descritivo', $diaNome)->first();

                if (! $dia || AulaSemana::where('id_dia_semana', $dia->id_dia_semana)->where('id_classe', $turma->id_classe)->exists()) {
                    continue;
                }

                $aula = Aula::create([
                    'primeira_aula' => $materias[$aulas[0]]->id_materia,
                    'segunda_aula' => $materias[$aulas[1]]->id_materia,
                    'terceira_aula' => $materias[$aulas[2]]->id_materia,
                    'quarta_aula' => $materias[$aulas[3]]->id_materia,
                    'quinta_aula' => $materias[$aulas[4]]->id_materia,
                    'sexta_aula' => $materias[$aulas[5]]->id_materia,
                ]);

                AulaSemana::updateOrCreate(
                    ['id_dia_semana' => $dia->id_dia_semana, 'id_classe' => $turma->id_classe],
                    ['id_aula' => $aula->id_aula]
                );
            }
        }

        $auditorio = Sala::where('descritivo', 'like', 'Audit%')->first();
        $reunioes = Sala::where('descritivo', 'like', 'Sala de Reuni%')->first();
        $criador = Usuario::find($coordenador->id_usuario);

        $eventos = [
            [
                'titulo' => 'Café com a Coordenação',
                'descricao' => 'Conversa aberta sobre a rotina escolar e o fechamento do semestre.',
                'data_evento' => '2026-12-11',
                'hora_inicio' => '09:00:00',
                'hora_fim' => '10:00:00',
                'id_sala' => $reunioes?->id_sala,
                'id_classe' => null,
            ],
            [
                'titulo' => 'Mostra de Projetos Integradores',
                'descricao' => 'Apresentação dos projetos desenvolvidos pelas turmas.',
                'data_evento' => '2026-12-15',
                'hora_inicio' => '14:00:00',
                'hora_fim' => '17:00:00',
                'id_sala' => $auditorio?->id_sala,
                'id_classe' => null,
            ],
            [
                'titulo' => 'Palestra: Carreiras em Tecnologia',
                'descricao' => 'Profissionais convidados falam sobre o mercado e oportunidades.',
                'data_evento' => '2026-12-16',
                'hora_inicio' => '10:00:00',
                'hora_fim' => '11:30:00',
                'id_sala' => $auditorio?->id_sala,
                'id_classe' => null,
            ],
            [
                'titulo' => 'Apresentação de TCC — 3º DS',
                'descricao' => 'Bancas de avaliação dos trabalhos de conclusão de curso.',
                'data_evento' => '2026-12-18',
                'hora_inicio' => '09:00:00',
                'hora_fim' => '12:00:00',
                'id_sala' => $reunioes?->id_sala,
                'id_classe' => $classe->id_classe,
            ],
        ];

        foreach ($eventos as $dados) {
            Evento::firstOrCreate(
                ['titulo' => $dados['titulo'], 'data_evento' => $dados['data_evento']],
                [
                    'descricao' => $dados['descricao'],
                    'hora_inicio' => $dados['hora_inicio'],
                    'hora_fim' => $dados['hora_fim'],
                    'id_sala' => $dados['id_sala'],
                    'id_classe' => $dados['id_classe'],
                    'id_usuario_criador' => $criador->id_usuario,
                    'id_coordenador' => $coordenador->id_coordenador,
                    'letivo' => true,
                ]
            );
        }
    }
}
