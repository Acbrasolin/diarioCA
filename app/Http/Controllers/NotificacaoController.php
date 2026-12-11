<?php

namespace App\Http\Controllers;

use App\Models\Notificacao;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificacaoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $notificacoes = Notificacao::where('id_usuario', $request->user()->id_usuario)
            ->orderByDesc('data_criacao')
            ->get();

        return response()->json($notificacoes);
    }

    public function marcarLida(Request $request, Notificacao $notificacao): JsonResponse
    {
        abort_unless($notificacao->id_usuario === $request->user()->id_usuario, 403);

        $notificacao->update(['visualizada' => true]);

        return response()->json([
            'message' => 'Notificação marcada como lida.',
            'notificacao' => $notificacao,
        ]);
    }

    public function marcarTodasLidas(Request $request): JsonResponse
    {
        Notificacao::where('id_usuario', $request->user()->id_usuario)
            ->where('visualizada', false)
            ->update(['visualizada' => true]);

        return response()->json(['message' => 'Todas as notificações foram marcadas como lidas.']);
    }
}
