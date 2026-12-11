<?php

namespace App\Http\Controllers;

use App\Models\AulaSemana;
use App\Models\CalendarioEvento;
use App\Models\Evento;
use App\Models\InscricaoEvento;
use App\Models\Notificacao;
use App\Models\Reclamacao;
use App\Models\Sala;
use App\Models\SolicitacaoEvento;
use App\Models\SolicitacaoPublicacao;
use App\Models\Status;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $usuario = $request->user()->load([
            'cargo',
            'aluno.classe.ano',
            'aluno.classe.curso',
            'aluno.classe.periodo',
            'aluno.classe.etec',
            'coordenador.etec',
            'coordenador.curso',
        ]);

        $etecId = $usuario->etecId();

        $eventos = Evento::with(['classe.ano', 'classe.curso', 'sala', 'criador'])
            ->when($etecId, function ($query) use ($etecId) {
                $query->where(function ($q) use ($etecId) {
                    $q->whereNull('id_classe')
                        ->orWhereHas('classe', fn ($c) => $c->where('id_etec', $etecId));
                });
            })
            ->orderBy('data_evento')
            ->orderBy('hora_inicio')
            ->limit(10)
            ->get();

        $notificacoesNaoLidas = Notificacao::where('id_usuario', $usuario->id_usuario)
            ->where('visualizada', false)
            ->count();

        $salas = Sala::when($etecId, fn ($q) => $q->where('id_etec', $etecId))
            ->orderBy('descritivo')
            ->get();

        $hoje = now()->toDateString();
        $calendarioPessoal = CalendarioEvento::where('tipo', 'pessoal')
            ->where('id_usuario', $usuario->id_usuario)
            ->where('data_evento', '>=', $hoje)
            ->orderBy('data_evento')
            ->orderBy('hora_inicio')
            ->limit(10)
            ->get();

        $classeId = $usuario->isAluno() ? $usuario->aluno?->id_classe : null;
        $calendarioTurma = CalendarioEvento::where('tipo', 'turma')
            ->when($classeId, fn ($q) => $q->where('id_classe', $classeId))
            ->when(! $classeId && $etecId, function ($q) use ($etecId) {
                $q->whereHas('classe', fn ($c) => $c->where('id_etec', $etecId));
            })
            ->where('data_evento', '>=', $hoje)
            ->orderBy('data_evento')
            ->orderBy('hora_inicio')
            ->limit(10)
            ->get();

        $payload = [
            'usuario' => $usuario,
            'eventos' => $eventos,
            'notificacoes_nao_lidas' => $notificacoesNaoLidas,
            'salas' => $salas,
            'calendario_resumo' => [
                'pessoal' => $calendarioPessoal,
                'turma' => $calendarioTurma,
            ],
        ];

        if ($usuario->isAluno()) {
            $aluno = $usuario->aluno;

            $inscricoesAtivas = InscricaoEvento::where('id_aluno', $aluno->id_aluno)
                ->whereIn('id_status', [Status::PENDENTE, Status::APROVADO])
                ->pluck('id_evento');

            $minhaReserva = SolicitacaoEvento::with(['sala', 'status', 'coordenador.usuario'])
                ->where('id_aluno', $aluno->id_aluno)
                ->latest('data_solicitacao')
                ->first();

            $totalReservas = SolicitacaoEvento::where('id_aluno', $aluno->id_aluno)
                ->whereIn('id_status', [Status::PENDENTE, Status::APROVADO])
                ->count();

            $diaSemanaIso = now()->dayOfWeekIso;
            $gradeHoje = null;
            if ($diaSemanaIso >= 1 && $diaSemanaIso <= 5) {
                $gradeHoje = AulaSemana::with([
                    'diaSemana',
                    'aula.primeiraMateria',
                    'aula.segundaMateria',
                    'aula.terceiraMateria',
                    'aula.quartaMateria',
                    'aula.quintaMateria',
                    'aula.sextaMateria',
                ])
                    ->where('id_classe', $aluno->id_classe)
                    ->where('id_dia_semana', $diaSemanaIso)
                    ->first();
            }

            $payload['dados_aluno'] = [
                'inscricoes_ids' => $inscricoesAtivas,
                'total_inscricoes' => $inscricoesAtivas->count(),
                'minha_reserva' => $minhaReserva,
                'total_reservas' => $totalReservas,
                'grade_hoje' => $gradeHoje,
            ];
        }

        if ($usuario->isCoordenador()) {
            $coord = $usuario->coordenador;

            $payload['dados_coordenador'] = [
                'solicitacoes_eventos_pendentes' => SolicitacaoEvento::where('id_status', Status::PENDENTE)
                    ->whereHas('aluno.classe', fn ($q) => $q->where('id_etec', $coord->id_etec))
                    ->count(),
                'solicitacoes_publicacao_pendentes' => SolicitacaoPublicacao::where('id_status', Status::PENDENTE)
                    ->whereHas('aluno.classe', fn ($q) => $q->where('id_etec', $coord->id_etec))
                    ->count(),
                'reclamacoes_pendentes' => Reclamacao::where('id_status', Status::PENDENTE)->count(),
            ];
        }

        return response()->json($payload);
    }
}
