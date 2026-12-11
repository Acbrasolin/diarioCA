<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreSolicitacaoEventoRequest;
use App\Models\Evento;
use App\Models\Notificacao;
use App\Models\Sala;
use App\Models\SolicitacaoEvento;
use App\Models\Status;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SolicitacaoEventoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $usuario = $request->user();

        if ($usuario->isAluno()) {
            $solicitacoes = SolicitacaoEvento::with([
                'aluno.usuario',
                'aluno.classe.curso',
                'sala',
                'classe.curso',
                'status',
                'coordenador.usuario',
            ])
                ->where('id_aluno', $usuario->aluno->id_aluno)
                ->orderByDesc('data_solicitacao')
                ->get();
        } else {
            $coord = $usuario->coordenador;
            $solicitacoes = SolicitacaoEvento::with([
                'aluno.usuario',
                'aluno.classe.curso',
                'sala',
                'classe.curso',
                'status',
                'coordenador.usuario',
            ])
                ->whereHas('aluno.classe', function ($q) use ($coord) {
                    $q->where('id_etec', $coord->id_etec);
                    if ($coord->id_curso !== null) {
                        $q->where('id_curso', $coord->id_curso);
                    }
                })
                ->orderByDesc('data_solicitacao')
                ->get();
        }

        return response()->json($solicitacoes);
    }

    public function store(StoreSolicitacaoEventoRequest $request): JsonResponse
    {
        $usuario = $request->user();
        $aluno = $usuario->aluno;
        $etecId = $usuario->etecId();

        if ($request->filled('id_sala')) {
            $sala = Sala::findOrFail($request->id_sala);
            if ($etecId && $sala->id_etec !== $etecId) {
                return response()->json([
                    'message' => 'A sala escolhida não pertence à sua ETEC.',
                    'errors' => ['id_sala' => ['A sala escolhida não pertence à sua ETEC.']],
                ], 422);
            }

            if ($request->filled('hora_inicio') && $request->filled('hora_fim')) {
                $conflito = Evento::where('id_sala', $sala->id_sala)
                    ->whereDate('data_evento', $request->data_evento)
                    ->where(function ($q) use ($request) {
                        $q->where('hora_inicio', '<', $request->hora_fim)
                            ->where('hora_fim', '>', $request->hora_inicio);
                    })
                    ->exists();

                if ($conflito) {
                    return response()->json([
                        'message' => 'Esta sala já está ocupada no horário informado.',
                        'errors' => ['id_sala' => ['Esta sala já está ocupada no horário informado.']],
                    ], 422);
                }
            }
        }

        $solicitacao = SolicitacaoEvento::create([
            'id_aluno' => $aluno->id_aluno,
            'titulo' => $request->titulo,
            'descricao' => $request->descricao,
            'data_evento' => $request->data_evento,
            'hora_inicio' => $request->hora_inicio,
            'hora_fim' => $request->hora_fim,
            'id_classe' => $request->id_classe ?: $aluno->id_classe,
            'id_sala' => $request->id_sala ?: null,
            'id_coordenador' => null,
            'id_status' => Status::PENDENTE,
            'data_solicitacao' => now(),
        ]);

        return response()->json([
            'message' => 'Solicitação enviada para análise da coordenação.',
            'solicitacao' => $solicitacao->load(['sala', 'classe', 'status']),
        ], 201);
    }

    public function aprovar(Request $request, SolicitacaoEvento $solicitacao): JsonResponse
    {
        $usuario = $request->user();
        abort_unless($usuario->isCoordenador(), 403);

        $coord = $usuario->coordenador;
        $solicitacao->load('aluno.classe');

        if ($solicitacao->aluno->classe->id_etec !== $coord->id_etec) {
            abort(403, 'Você não pode aprovar solicitações de outra ETEC.');
        }

        if ($solicitacao->id_sala && $solicitacao->hora_inicio && $solicitacao->hora_fim) {
            $conflito = Evento::where('id_sala', $solicitacao->id_sala)
                ->whereDate('data_evento', $solicitacao->data_evento)
                ->where(function ($q) use ($solicitacao) {
                    $q->where('hora_inicio', '<', $solicitacao->hora_fim)
                        ->where('hora_fim', '>', $solicitacao->hora_inicio);
                })
                ->exists();

            if ($conflito) {
                return response()->json([
                    'message' => 'Não foi possível aprovar: já existe um evento confirmado nesta sala e horário.',
                ], 422);
            }
        }

        $evento = DB::transaction(function () use ($solicitacao, $coord) {
            $solicitacao->update([
                'id_status' => Status::APROVADO,
                'id_coordenador' => $coord->id_coordenador,
            ]);

            $evento = Evento::create([
                'titulo' => $solicitacao->titulo,
                'descricao' => $solicitacao->descricao,
                'data_evento' => $solicitacao->data_evento,
                'hora_inicio' => $solicitacao->hora_inicio,
                'hora_fim' => $solicitacao->hora_fim,
                'id_classe' => $solicitacao->id_classe,
                'id_sala' => $solicitacao->id_sala,
                'id_usuario_criador' => $solicitacao->aluno->id_usuario,
                'id_coordenador' => $coord->id_coordenador,
                'letivo' => true,
            ]);

            Notificacao::create([
                'id_usuario' => $solicitacao->aluno->id_usuario,
                'titulo' => 'Evento aprovado',
                'mensagem' => "Sua proposta \"{$solicitacao->titulo}\" foi aprovada e adicionada ao calendário.",
                'data_criacao' => now(),
                'visualizada' => false,
            ]);

            return $evento;
        });

        return response()->json([
            'message' => 'Solicitação aprovada e evento criado no calendário.',
            'solicitacao' => $solicitacao->fresh(['status', 'coordenador.usuario', 'sala', 'aluno.usuario']),
            'evento' => $evento->load(['sala', 'criador', 'coordenador.usuario']),
        ]);
    }

    public function recusar(Request $request, SolicitacaoEvento $solicitacao): JsonResponse
    {
        $usuario = $request->user();
        abort_unless($usuario->isCoordenador(), 403);

        $coord = $usuario->coordenador;
        $solicitacao->load('aluno.classe');

        if ($solicitacao->aluno->classe->id_etec !== $coord->id_etec) {
            abort(403, 'Você não pode recusar solicitações de outra ETEC.');
        }

        $solicitacao->update([
            'id_status' => Status::RECUSADO,
            'id_coordenador' => $coord->id_coordenador,
        ]);

        Notificacao::create([
            'id_usuario' => $solicitacao->aluno->id_usuario,
            'titulo' => 'Proposta recusada',
            'mensagem' => "Sua proposta \"{$solicitacao->titulo}\" não foi aprovada pela coordenação.",
            'data_criacao' => now(),
            'visualizada' => false,
        ]);

        return response()->json([
            'message' => 'Solicitação recusada.',
            'solicitacao' => $solicitacao->fresh(['status', 'coordenador.usuario', 'sala', 'aluno.usuario']),
        ]);
    }
}
