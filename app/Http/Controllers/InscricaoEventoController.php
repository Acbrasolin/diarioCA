<?php

namespace App\Http\Controllers;

use App\Models\Evento;
use App\Models\InscricaoEvento;
use App\Models\Notificacao;
use App\Models\Status;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InscricaoEventoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $usuario = $request->user();

        if ($usuario->isAluno()) {
            $inscricoes = InscricaoEvento::with(['evento.sala', 'evento.classe', 'status'])
                ->where('id_aluno', $usuario->aluno->id_aluno)
                ->orderByDesc('data_inscricao')
                ->get();
        } else {
            $etecId = $usuario->etecId();
            $inscricoes = InscricaoEvento::with(['evento', 'aluno.usuario', 'aluno.classe.curso', 'status'])
                ->when($etecId, function ($q) use ($etecId) {
                    $q->whereHas('aluno.classe', fn ($c) => $c->where('id_etec', $etecId));
                })
                ->orderByDesc('data_inscricao')
                ->get();
        }

        return response()->json($inscricoes);
    }

    public function store(Request $request, Evento $evento): JsonResponse
    {
        $usuario = $request->user();
        abort_unless($usuario->isAluno(), 403);

        $aluno = $usuario->aluno;

        $existente = InscricaoEvento::where('id_evento', $evento->id_evento)
            ->where('id_aluno', $aluno->id_aluno)
            ->first();

        if ($existente) {
            if ($existente->id_status === Status::CANCELADO) {
                $existente->update([
                    'id_status' => Status::APROVADO,
                    'data_inscricao' => now(),
                ]);

                return response()->json([
                    'message' => 'Inscrição reativada com sucesso.',
                    'inscricao' => $existente->fresh('status'),
                ]);
            }

            return response()->json([
                'message' => 'Você já está inscrito neste evento.',
                'inscricao' => $existente->load('status'),
            ]);
        }

        $inscricao = InscricaoEvento::create([
            'id_evento' => $evento->id_evento,
            'id_aluno' => $aluno->id_aluno,
            'data_inscricao' => now(),
            'id_status' => Status::APROVADO,
        ]);

        Notificacao::create([
            'id_usuario' => $usuario->id_usuario,
            'titulo' => 'Inscrição confirmada',
            'mensagem' => "Sua inscrição no evento \"{$evento->titulo}\" foi confirmada.",
            'data_criacao' => now(),
            'visualizada' => false,
        ]);

        return response()->json([
            'message' => 'Inscrição realizada com sucesso.',
            'inscricao' => $inscricao->load('status'),
        ], 201);
    }

    public function cancelar(Request $request, InscricaoEvento $inscricao): JsonResponse
    {
        $usuario = $request->user();
        abort_unless($usuario->isAluno() && $inscricao->id_aluno === $usuario->aluno->id_aluno, 403);

        $inscricao->update(['id_status' => Status::CANCELADO]);

        return response()->json([
            'message' => 'Inscrição cancelada.',
            'inscricao' => $inscricao->fresh('status'),
        ]);
    }

    public function atualizarStatus(Request $request, InscricaoEvento $inscricao): JsonResponse
    {
        abort_unless($request->user()->isCoordenador(), 403);

        $dados = $request->validate([
            'id_status' => ['required', 'in:'.implode(',', [Status::APROVADO, Status::RECUSADO, Status::CONCLUIDO])],
        ]);

        $inscricao->update(['id_status' => $dados['id_status']]);
        $inscricao->load(['aluno', 'evento', 'status']);

        Notificacao::create([
            'id_usuario' => $inscricao->aluno->id_usuario,
            'titulo' => 'Atualização de inscrição',
            'mensagem' => "Sua inscrição em \"{$inscricao->evento->titulo}\" foi marcada como {$inscricao->status->descritivo}.",
            'data_criacao' => now(),
            'visualizada' => false,
        ]);

        return response()->json([
            'message' => 'Status da inscrição atualizado.',
            'inscricao' => $inscricao,
        ]);
    }
}
