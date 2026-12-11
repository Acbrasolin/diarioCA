<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Evento;
use App\Models\InscricaoEvento;
use App\Models\Status;
use App\Models\Usuario;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EventController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var Usuario $usuario */
        $usuario = $request->user()->load('aluno');
        $aluno = $usuario->aluno;

        $query = Evento::with(['sala', 'classe.ano', 'classe.curso', 'criador.cargo'])
            ->orderBy('data_evento')
            ->orderBy('hora_inicio');

        $kind = $request->query('kind');
        if ($kind === 'notice') {
            $query->whereNull('id_classe')->where('letivo', false);
        } elseif ($kind === 'public') {
            $query->whereNull('id_classe')->where('letivo', true);
        } elseif ($kind === 'class') {
            if ($aluno) {
                $query->where('id_classe', $aluno->id_classe);
            } else {
                $query->whereNotNull('id_classe');
            }
        } elseif ($aluno) {
            $query->where(function ($q) use ($aluno) {
                $q->whereNull('id_classe')
                    ->orWhere('id_classe', $aluno->id_classe);
            });
        }

        $subscribedIds = $aluno
            ? InscricaoEvento::where('id_aluno', $aluno->id_aluno)
                ->pluck('id_evento')
                ->all()
            : [];

        if ($request->boolean('subscribed') && $aluno) {
            $query->whereIn('id_evento', $subscribedIds);
        }

        $events = $query->get()->map(
            fn (Evento $evento) => $this->formatEvent($evento, $subscribedIds),
        );

        return response()->json(['data' => $events]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        /** @var Usuario $usuario */
        $usuario = $request->user()->load('aluno');
        $aluno = $usuario->aluno;

        $evento = Evento::with(['sala', 'classe.ano', 'classe.curso', 'criador.cargo'])
            ->findOrFail($id);

        $subscribedIds = $aluno
            ? InscricaoEvento::where('id_aluno', $aluno->id_aluno)
                ->pluck('id_evento')
                ->all()
            : [];

        return response()->json([
            'data' => $this->formatEvent($evento, $subscribedIds),
        ]);
    }

    public function subscribe(Request $request, int $id): JsonResponse
    {
        /** @var Usuario $usuario */
        $usuario = $request->user()->load('aluno');
        $aluno = $usuario->aluno;

        if (! $aluno) {
            return response()->json([
                'message' => 'Apenas alunos podem se inscrever em eventos.',
            ], 403);
        }

        $evento = Evento::findOrFail($id);
        $status = Status::firstOrCreate(['descritivo' => 'Aprovado']);

        InscricaoEvento::firstOrCreate(
            [
                'id_evento' => $evento->id_evento,
                'id_aluno' => $aluno->id_aluno,
            ],
            [
                'id_status' => $status->id_status,
            ],
        );

        return response()->json(['message' => 'Inscrição confirmada.'], 201);
    }

    public function unsubscribe(Request $request, int $id): JsonResponse
    {
        /** @var Usuario $usuario */
        $usuario = $request->user()->load('aluno');
        $aluno = $usuario->aluno;

        if (! $aluno) {
            return response()->json([
                'message' => 'Apenas alunos podem cancelar inscrições.',
            ], 403);
        }

        InscricaoEvento::where('id_evento', $id)
            ->where('id_aluno', $aluno->id_aluno)
            ->delete();

        return response()->json(['message' => 'Inscrição cancelada.']);
    }

    /**
     * @param  array<int, int>  $subscribedIds
     */
    private function formatEvent(Evento $evento, array $subscribedIds): array
    {
        $kind = $evento->id_classe !== null
            ? 'class'
            : ($evento->letivo ? 'public' : 'notice');

        $autorCargo = $evento->criador?->cargo?->descritivo;

        return [
            'id' => $evento->id_evento,
            'titulo' => $evento->titulo,
            'descricao' => $evento->descricao,
            'data_evento' => $evento->data_evento,
            'hora_inicio' => substr((string) $evento->hora_inicio, 0, 5),
            'hora_fim' => substr((string) $evento->hora_fim, 0, 5),
            'kind' => $kind,
            'letivo' => (bool) $evento->letivo,
            'sala' => $evento->sala?->descritivo,
            'classe' => $evento->classe
                ? trim(($evento->classe->ano?->descritivo ?? '').' '.($evento->classe->curso?->descritivo ?? ''))
                : null,
            'autor' => $autorCargo ?: 'Coordenação',
            'inscrito' => in_array($evento->id_evento, $subscribedIds, true),
        ];
    }
}
