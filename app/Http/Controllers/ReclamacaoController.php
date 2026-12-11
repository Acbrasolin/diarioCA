<?php

namespace App\Http\Controllers;

use App\Models\CategoriaReclamacao;
use App\Models\Notificacao;
use App\Models\Reclamacao;
use App\Models\Status;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReclamacaoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $usuario = $request->user();

        if ($usuario->isCoordenador()) {
            $reclamacoes = Reclamacao::with(['usuario', 'categoria', 'status', 'coordenador.usuario'])
                ->orderByDesc('data_criacao')
                ->get();
        } else {
            $reclamacoes = Reclamacao::with(['categoria', 'status', 'coordenador.usuario'])
                ->where('id_usuario', $usuario->id_usuario)
                ->orderByDesc('data_criacao')
                ->get();
        }

        return response()->json([
            'reclamacoes' => $reclamacoes,
            'categorias' => CategoriaReclamacao::orderBy('descritivo')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $dados = $request->validate([
            'id_categoria' => ['required', 'exists:categorias_reclamacoes,id_categoria'],
            'descricao' => ['required', 'string', 'min:5'],
            'arquivo' => ['nullable', 'file', 'max:5120', 'mimes:pdf,png,jpg,jpeg,doc,docx'],
        ]);

        $caminhoArquivo = $request->file('arquivo')?->store('documentos', 'public');

        $reclamacao = Reclamacao::create([
            'id_usuario' => $request->user()->id_usuario,
            'id_categoria' => $dados['id_categoria'],
            'id_coordenador' => null,
            'descricao' => $dados['descricao'],
            'resposta' => null,
            'arquivo' => $caminhoArquivo,
            'data_criacao' => now(),
            'id_status' => Status::PENDENTE,
        ]);

        return response()->json([
            'message' => 'Solicitação registrada com sucesso.',
            'reclamacao' => $reclamacao->load(['categoria', 'status']),
        ], 201);
    }

    public function responder(Request $request, Reclamacao $reclamacao): JsonResponse
    {
        $usuario = $request->user();
        abort_unless($usuario->isCoordenador(), 403);

        $dados = $request->validate([
            'resposta' => ['required', 'string', 'min:3'],
            'id_status' => ['required', 'in:'.implode(',', [Status::APROVADO, Status::RECUSADO, Status::CONCLUIDO])],
        ]);

        DB::transaction(function () use ($reclamacao, $usuario, $dados) {
            $reclamacao->update([
                'id_coordenador' => $usuario->coordenador->id_coordenador,
                'resposta' => $dados['resposta'],
                'id_status' => $dados['id_status'],
            ]);

            Notificacao::create([
                'id_usuario' => $reclamacao->id_usuario,
                'titulo' => 'Nova resposta na sua reclamação',
                'mensagem' => 'A coordenação respondeu à sua manifestação: '.$dados['resposta'],
                'data_criacao' => now(),
                'visualizada' => false,
            ]);
        });

        return response()->json([
            'message' => 'Resposta enviada com sucesso.',
            'reclamacao' => $reclamacao->fresh(['categoria', 'status', 'coordenador.usuario']),
        ]);
    }
}
