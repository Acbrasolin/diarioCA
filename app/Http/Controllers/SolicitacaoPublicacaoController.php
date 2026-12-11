<?php

namespace App\Http\Controllers;

use App\Models\Notificacao;
use App\Models\SolicitacaoPublicacao;
use App\Models\Status;
use App\Models\UsuarioCoordenador;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SolicitacaoPublicacaoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $usuario = $request->user();

        if ($usuario->isAluno()) {
            $solicitacoes = SolicitacaoPublicacao::with(['coordenador.usuario', 'status'])
                ->where('id_aluno', $usuario->aluno->id_aluno)
                ->orderByDesc('data_solicitacao')
                ->get();
        } else {
            $coord = $usuario->coordenador;
            $solicitacoes = SolicitacaoPublicacao::with(['aluno.usuario', 'aluno.classe.ano', 'aluno.classe.curso', 'status'])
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

    public function store(Request $request): JsonResponse
    {
        $usuario = $request->user();
        abort_unless($usuario->isAluno(), 403);

        $aluno = $usuario->aluno->load('classe');

        if ($aluno->pode_publicar) {
            return response()->json(['message' => 'Você já possui autorização para publicar eventos.']);
        }

        $pendente = SolicitacaoPublicacao::where('id_aluno', $aluno->id_aluno)
            ->where('id_status', Status::PENDENTE)
            ->exists();

        if ($pendente) {
            return response()->json(['message' => 'Você já possui uma solicitação de autorização pendente.']);
        }

        $coordenador = UsuarioCoordenador::where('id_etec', $aluno->classe->id_etec)
            ->where('id_curso', $aluno->classe->id_curso)
            ->first()
            ?? UsuarioCoordenador::where('id_etec', $aluno->classe->id_etec)
                ->whereNull('id_curso')
                ->first();

        if (! $coordenador) {
            return response()->json([
                'message' => 'Nenhum coordenador disponível para sua ETEC no momento.',
            ], 422);
        }

        $solicitacao = SolicitacaoPublicacao::create([
            'id_aluno' => $aluno->id_aluno,
            'id_coordenador' => $coordenador->id_coordenador,
            'id_status' => Status::PENDENTE,
            'data_solicitacao' => now(),
        ]);

        return response()->json([
            'message' => 'Solicitação de autorização enviada à coordenação.',
            'solicitacao' => $solicitacao->load('status'),
        ], 201);
    }

    public function aprovar(Request $request, SolicitacaoPublicacao $solicitacao): JsonResponse
    {
        $usuario = $request->user();
        abort_unless($usuario->isCoordenador(), 403);

        $coord = $usuario->coordenador;
        $solicitacao->load('aluno.classe');

        if ($solicitacao->aluno->classe->id_etec !== $coord->id_etec) {
            abort(403);
        }

        DB::transaction(function () use ($solicitacao, $coord) {
            $solicitacao->update([
                'id_status' => Status::APROVADO,
                'id_coordenador' => $coord->id_coordenador,
                'data_resposta' => now(),
            ]);

            $solicitacao->aluno->update(['pode_publicar' => true]);

            Notificacao::create([
                'id_usuario' => $solicitacao->aluno->id_usuario,
                'titulo' => 'Permissão concedida',
                'mensagem' => 'Sua solicitação de autorização para publicar eventos foi aprovada.',
                'data_criacao' => now(),
                'visualizada' => false,
            ]);
        });

        return response()->json([
            'message' => 'Autorização de publicação concedida.',
            'solicitacao' => $solicitacao->fresh('status'),
        ]);
    }

    public function recusar(Request $request, SolicitacaoPublicacao $solicitacao): JsonResponse
    {
        $usuario = $request->user();
        abort_unless($usuario->isCoordenador(), 403);

        $coord = $usuario->coordenador;
        $solicitacao->load('aluno.classe');

        if ($solicitacao->aluno->classe->id_etec !== $coord->id_etec) {
            abort(403);
        }

        DB::transaction(function () use ($solicitacao, $coord) {
            $solicitacao->update([
                'id_status' => Status::RECUSADO,
                'id_coordenador' => $coord->id_coordenador,
                'data_resposta' => now(),
            ]);

            $solicitacao->aluno->update(['pode_publicar' => false]);

            Notificacao::create([
                'id_usuario' => $solicitacao->aluno->id_usuario,
                'titulo' => 'Permissão recusada',
                'mensagem' => 'Sua solicitação de autorização para publicar eventos foi recusada.',
                'data_criacao' => now(),
                'visualizada' => false,
            ]);
        });

        return response()->json([
            'message' => 'Solicitação recusada.',
            'solicitacao' => $solicitacao->fresh('status'),
        ]);
    }
}
