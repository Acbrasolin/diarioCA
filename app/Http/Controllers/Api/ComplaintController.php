<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CategoriaReclamacao;
use App\Models\Reclamacao;
use App\Models\Status;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ComplaintController extends Controller
{
    public function categories(): JsonResponse
    {
        $categories = CategoriaReclamacao::orderBy('descritivo')
            ->get()
            ->map(fn (CategoriaReclamacao $c) => [
                'id' => $c->id_categoria,
                'nome' => $c->descritivo,
            ]);

        return response()->json(['data' => $categories]);
    }

    public function index(Request $request): JsonResponse
    {
        $items = Reclamacao::with(['categoria', 'status'])
            ->where('id_usuario', $request->user()->id_usuario)
            ->orderByDesc('id_reclamacao')
            ->get()
            ->map(fn (Reclamacao $r) => $this->formatComplaint($r));

        return response()->json(['data' => $items]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'id_categoria' => ['required', 'integer', 'exists:categorias_reclamacoes,id_categoria'],
            'descricao' => ['required', 'string', 'min:10', 'max:1000'],
        ]);

        $status = Status::firstOrCreate(['descritivo' => 'Pendente']);

        $created = Reclamacao::create([
            'id_usuario' => $request->user()->id_usuario,
            'id_categoria' => $validated['id_categoria'],
            'descricao' => $validated['descricao'],
            'id_status' => $status->id_status,
        ]);

        $created->load(['categoria', 'status']);

        return response()->json([
            'data' => $this->formatComplaint($created),
        ], 201);
    }

    private function formatComplaint(Reclamacao $r): array
    {
        return [
            'id' => $r->id_reclamacao,
            'categoria' => $r->categoria?->descritivo ?? 'Geral',
            'descricao' => $r->descricao,
            'resposta' => $r->resposta,
            'status' => $r->status?->descritivo ?? 'Pendente',
            'data_criacao' => (string) ($r->data_criacao ?? now()),
        ];
    }
}
