<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Notificacao;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $items = Notificacao::where('id_usuario', $request->user()->id_usuario)
            ->orderByDesc('id_notificacao')
            ->get()
            ->map(fn (Notificacao $n) => [
                'id' => $n->id_notificacao,
                'titulo' => $n->titulo,
                'mensagem' => $n->mensagem,
                'data_criacao' => (string) $n->data_criacao,
                'visualizada' => (bool) $n->visualizada,
            ]);

        return response()->json(['data' => $items]);
    }

    public function markRead(Request $request, int $id): JsonResponse
    {
        $notificacao = Notificacao::where('id_usuario', $request->user()->id_usuario)
            ->findOrFail($id);

        $notificacao->visualizada = true;
        $notificacao->save();

        return response()->json(['message' => 'Notificação marcada como lida.']);
    }
}
