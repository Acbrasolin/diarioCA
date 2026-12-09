<?php

namespace App\Http\Controllers;

use App\Models\Sala;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SalaController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $usuario = $request->user();
        $etecId = $usuario->etecId();

        $salas = Sala::with('etec')
            ->when($etecId && ! $usuario->isCoordenadorGeral(), fn ($q) => $q->where('id_etec', $etecId))
            ->orderBy('descritivo')
            ->get();

        return response()->json($salas);
    }

    public function store(Request $request): JsonResponse
    {
        abort_unless($request->user()->isCoordenador(), 403);

        $dados = $request->validate([
            'descritivo' => ['required', 'string', 'max:60'],
            'id_etec' => ['required', 'exists:etecs,id_etec'],
        ]);

        $sala = Sala::create($dados);

        return response()->json([
            'message' => 'Sala cadastrada com sucesso.',
            'sala' => $sala->load('etec'),
        ], 201);
    }

    public function destroy(Request $request, Sala $sala): JsonResponse
    {
        abort_unless($request->user()->isCoordenador(), 403);

        if ($sala->eventos()->exists() || $sala->solicitacoesEventos()->exists()) {
            return response()->json([
                'message' => 'Não é possível excluir uma sala vinculada a eventos ou solicitações.',
            ], 422);
        }

        $sala->delete();

        return response()->json(['message' => 'Sala removida com sucesso.']);
    }
}
