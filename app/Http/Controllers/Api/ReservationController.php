<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Sala;
use App\Models\SolicitacaoEvento;
use App\Models\Status;
use App\Models\Usuario;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReservationController extends Controller
{
    public function rooms(): JsonResponse
    {
        $rooms = Sala::orderBy('descritivo')
            ->get()
            ->map(fn (Sala $sala) => [
                'id' => $sala->id_sala,
                'descritivo' => $sala->descritivo,
            ]);

        return response()->json(['data' => $rooms]);
    }

    public function index(Request $request): JsonResponse
    {
        /** @var Usuario $usuario */
        $usuario = $request->user()->load('aluno');
        $aluno = $usuario->aluno;

        if (! $aluno) {
            return response()->json(['data' => []]);
        }

        $items = SolicitacaoEvento::with(['sala', 'status'])
            ->where('id_aluno', $aluno->id_aluno)
            ->orderByDesc('id_solicitacao_evento')
            ->get()
            ->map(fn (SolicitacaoEvento $req) => $this->formatReservation($req));

        return response()->json(['data' => $items]);
    }

    public function store(Request $request): JsonResponse
    {
        /** @var Usuario $usuario */
        $usuario = $request->user()->load('aluno');
        $aluno = $usuario->aluno;

        if (! $aluno) {
            return response()->json([
                'message' => 'Apenas alunos podem solicitar reservas de espaço.',
            ], 403);
        }

        $validated = $request->validate([
            'titulo' => ['required', 'string', 'min:3', 'max:100'],
            'descricao' => ['required', 'string', 'min:10', 'max:1000'],
            'data_evento' => ['required', 'date_format:Y-m-d'],
            'hora_inicio' => ['required', 'date_format:H:i'],
            'hora_fim' => ['required', 'date_format:H:i', 'after:hora_inicio'],
            'id_sala' => ['required', 'integer', 'exists:salas,id_sala'],
        ]);

        $status = Status::firstOrCreate(['descritivo' => 'Pendente']);

        $created = SolicitacaoEvento::create([
            'id_aluno' => $aluno->id_aluno,
            'titulo' => $validated['titulo'],
            'descricao' => $validated['descricao'],
            'data_evento' => $validated['data_evento'],
            'hora_inicio' => $validated['hora_inicio'],
            'hora_fim' => $validated['hora_fim'],
            'id_classe' => $aluno->id_classe,
            'id_sala' => $validated['id_sala'],
            'id_status' => $status->id_status,
        ]);

        $created->load(['sala', 'status']);

        return response()->json([
            'data' => $this->formatReservation($created),
        ], 201);
    }

    private function formatReservation(SolicitacaoEvento $req): array
    {
        return [
            'id' => $req->id_solicitacao_evento,
            'titulo' => $req->titulo,
            'descricao' => $req->descricao,
            'data_evento' => $req->data_evento,
            'hora_inicio' => substr((string) $req->hora_inicio, 0, 5),
            'hora_fim' => substr((string) $req->hora_fim, 0, 5),
            'sala' => $req->sala?->descritivo,
            'id_sala' => $req->id_sala,
            'status' => $req->status?->descritivo ?? 'Pendente',
            'data_solicitacao' => (string) ($req->data_solicitacao ?? now()),
        ];
    }
}
