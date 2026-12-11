<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreEventoRequest;
use App\Models\Evento;
use App\Models\InscricaoEvento;
use App\Models\Sala;
use App\Models\Status;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EventoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $usuario = $request->user();
        $etecId = $usuario->etecId();

        $eventos = Evento::with([
            'classe.ano',
            'classe.curso',
            'classe.periodo',
            'sala',
            'criador.aluno.classe.curso',
            'criador.coordenador.curso',
            'coordenador.usuario',
        ])
            ->when($etecId, function ($query) use ($etecId) {
                $query->where(function ($q) use ($etecId) {
                    $q->whereNull('id_classe')
                        ->orWhereHas('classe', fn ($c) => $c->where('id_etec', $etecId));
                });
            })
            ->when($request->boolean('com_sala'), fn ($q) => $q->whereNotNull('id_sala'))
            ->when($request->filled('id_sala'), fn ($q) => $q->where('id_sala', $request->id_sala))
            ->when($request->filled('data_evento'), fn ($q) => $q->whereDate('data_evento', $request->data_evento))
            ->when($request->filled('id_classe'), fn ($q) => $q->where('id_classe', $request->id_classe))
            ->when($request->filled('busca'), function ($q) use ($request) {
                $termo = '%'.$request->busca.'%';
                $q->where(function ($sub) use ($termo) {
                    $sub->where('titulo', 'like', $termo)
                        ->orWhere('descricao', 'like', $termo);
                });
            })
            ->orderBy('data_evento')
            ->orderBy('hora_inicio')
            ->get();

        $inscricoesIds = [];
        if ($usuario->isAluno()) {
            $inscricoesIds = InscricaoEvento::where('id_aluno', $usuario->aluno->id_aluno)
                ->whereIn('id_status', [Status::PENDENTE, Status::APROVADO])
                ->pluck('id_evento');
        }

        return response()->json([
            'eventos' => $eventos,
            'inscricoes_ids' => $inscricoesIds,
        ]);
    }

    public function store(StoreEventoRequest $request): JsonResponse
    {
        $usuario = $request->user();
        $etecId = $usuario->etecId();

        if ($request->filled('id_sala')) {
            $sala = Sala::findOrFail($request->id_sala);
            if ($etecId && $sala->id_etec !== $etecId) {
                return response()->json([
                    'message' => 'A sala selecionada não pertence à sua ETEC.',
                    'errors' => ['id_sala' => ['A sala selecionada não pertence à sua ETEC.']],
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
                        'message' => 'Já existe um evento reservado para esta sala neste horário.',
                        'errors' => ['id_sala' => ['Já existe um evento reservado para esta sala neste horário.']],
                    ], 422);
                }
            }
        }

        $evento = Evento::create([
            'titulo' => $request->titulo,
            'descricao' => $request->descricao,
            'data_evento' => $request->data_evento,
            'hora_inicio' => $request->hora_inicio,
            'hora_fim' => $request->hora_fim,
            'id_classe' => $request->id_classe ?: null,
            'id_sala' => $request->id_sala ?: null,
            'id_usuario_criador' => $usuario->id_usuario,
            'id_coordenador' => $usuario->coordenador?->id_coordenador,
            'letivo' => $request->boolean('letivo', true),
        ]);

        return response()->json([
            'message' => 'Evento criado com sucesso.',
            'evento' => $evento->load(['classe', 'sala', 'criador', 'coordenador.usuario']),
        ], 201);
    }

    public function show(Request $request, Evento $evento): JsonResponse
    {
        $evento->load(['classe.ano', 'classe.curso', 'classe.periodo', 'sala', 'criador', 'coordenador.usuario', 'inscricoes.aluno.usuario', 'inscricoes.status']);

        $minhaInscricao = null;
        if ($request->user()->isAluno()) {
            $minhaInscricao = $evento->inscricoes
                ->firstWhere('id_aluno', $request->user()->aluno->id_aluno);
        }

        return response()->json([
            'evento' => $evento,
            'minha_inscricao' => $minhaInscricao,
        ]);
    }

    public function destroy(Request $request, Evento $evento): JsonResponse
    {
        $usuario = $request->user();
        abort_unless(
            $usuario->isCoordenador() || $evento->id_usuario_criador === $usuario->id_usuario,
            403
        );

        $evento->inscricoes()->delete();
        $evento->delete();

        return response()->json(['message' => 'Evento removido com sucesso.']);
    }
}
