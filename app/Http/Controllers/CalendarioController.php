<?php

namespace App\Http\Controllers;

use App\Models\CalendarioEvento;
use App\Models\Evento;
use App\Models\InscricaoEvento;
use App\Models\Status;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CalendarioController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $usuario = $request->user()->load(['aluno.classe', 'coordenador']);
        $etecId = $usuario->etecId();
        $classeId = $usuario->isAluno()
            ? $usuario->aluno?->id_classe
            : ($request->integer('id_classe') ?: null);

        $pessoal = CalendarioEvento::where('tipo', 'pessoal')
            ->where('id_usuario', $usuario->id_usuario)
            ->orderBy('data_evento')
            ->orderBy('hora_inicio')
            ->get();

        $turma = CalendarioEvento::with(['classe.ano', 'classe.curso', 'classe.periodo', 'usuario'])
            ->where('tipo', 'turma')
            ->when($classeId, fn ($q) => $q->where('id_classe', $classeId))
            ->when(! $classeId && $etecId, function ($q) use ($etecId) {
                $q->whereHas('classe', fn ($c) => $c->where('id_etec', $etecId));
            })
            ->orderBy('data_evento')
            ->orderBy('hora_inicio')
            ->get();

        $eventosEscola = Evento::with(['classe.ano', 'classe.curso', 'sala'])
            ->when($etecId, function ($query) use ($etecId) {
                $query->where(function ($q) use ($etecId) {
                    $q->whereNull('id_classe')
                        ->orWhereHas('classe', fn ($c) => $c->where('id_etec', $etecId));
                });
            })
            ->orderBy('data_evento')
            ->orderBy('hora_inicio')
            ->get();

        $inscricoesIds = $usuario->isAluno()
            ? InscricaoEvento::where('id_aluno', $usuario->aluno->id_aluno)
                ->whereIn('id_status', [Status::PENDENTE, Status::APROVADO])
                ->pluck('id_evento')
                ->all()
            : [];

        $eventosEscola->each(function ($ev) use ($inscricoesIds) {
            $ev->setAttribute('inscrito', in_array($ev->id_evento, $inscricoesIds, true));
        });

        $isRepresentante = $usuario->isAluno() && (bool) $usuario->aluno?->representante;
        $isDocente = $usuario->isCoordenador();

        return response()->json([
            'pessoal' => $pessoal,
            'turma' => $turma,
            'eventos_escola' => $eventosEscola,
            'permissoes' => [
                'pode_editar_turma' => $isRepresentante || $isDocente,
                'is_representante' => $isRepresentante,
                'is_docente' => $isDocente,
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $usuario = $request->user()->load(['aluno', 'coordenador']);

        $dados = $request->validate([
            'titulo' => ['required', 'string', 'max:120'],
            'descricao' => ['nullable', 'string', 'max:1000'],
            'data_evento' => ['required', 'date'],
            'hora_inicio' => ['nullable', 'date_format:H:i'],
            'hora_fim' => ['nullable', 'date_format:H:i'],
            'tipo' => ['required', 'in:pessoal,turma'],
            'id_classe' => ['nullable', 'integer', 'exists:classes,id_classe'],
        ]);

        if ($dados['tipo'] === 'turma' && ! $this->podeEditarTurma($usuario)) {
            return response()->json([
                'message' => 'Apenas o aluno representante ou docente pode alterar o calendário da turma/turno.',
            ], 403);
        }

        $classeId = null;
        if ($dados['tipo'] === 'turma') {
            $classeId = $usuario->isAluno()
                ? $usuario->aluno?->id_classe
                : ($dados['id_classe'] ?? null);

            if (! $classeId) {
                return response()->json([
                    'message' => 'Selecione a turma/turno para o evento.',
                ], 422);
            }
        }

        $evento = CalendarioEvento::create([
            'titulo' => $dados['titulo'],
            'descricao' => $dados['descricao'] ?? null,
            'data_evento' => $dados['data_evento'],
            'hora_inicio' => $dados['hora_inicio'] ?? null,
            'hora_fim' => $dados['hora_fim'] ?? null,
            'tipo' => $dados['tipo'],
            'id_usuario' => $usuario->id_usuario,
            'id_classe' => $classeId,
        ]);

        return response()->json($evento, 201);
    }

    public function update(Request $request, CalendarioEvento $calendarioEvento): JsonResponse
    {
        $usuario = $request->user()->load(['aluno', 'coordenador']);

        if (! $this->podeGerenciarEvento($usuario, $calendarioEvento)) {
            return response()->json([
                'message' => 'Você não tem permissão para alterar este evento.',
            ], 403);
        }

        $dados = $request->validate([
            'titulo' => ['sometimes', 'required', 'string', 'max:120'],
            'descricao' => ['nullable', 'string', 'max:1000'],
            'data_evento' => ['sometimes', 'required', 'date'],
            'hora_inicio' => ['nullable', 'date_format:H:i'],
            'hora_fim' => ['nullable', 'date_format:H:i'],
        ]);

        $calendarioEvento->update($dados);

        return response()->json($calendarioEvento);
    }

    public function destroy(Request $request, CalendarioEvento $calendarioEvento): JsonResponse
    {
        $usuario = $request->user()->load(['aluno', 'coordenador']);

        if (! $this->podeGerenciarEvento($usuario, $calendarioEvento)) {
            return response()->json([
                'message' => 'Você não tem permissão para excluir este evento.',
            ], 403);
        }

        $calendarioEvento->delete();

        return response()->json(['message' => 'Evento removido do calendário.']);
    }

    private function podeEditarTurma($usuario): bool
    {
        if ($usuario->isCoordenador()) {
            return true;
        }

        return $usuario->isAluno() && (bool) $usuario->aluno?->representante;
    }

    private function podeGerenciarEvento($usuario, CalendarioEvento $evento): bool
    {
        if ($evento->tipo === 'pessoal') {
            return (int) $evento->id_usuario === (int) $usuario->id_usuario;
        }

        if (! $this->podeEditarTurma($usuario)) {
            return false;
        }

        if ($usuario->isAluno()) {
            return (int) $evento->id_classe === (int) $usuario->aluno?->id_classe;
        }

        return true;
    }
}
