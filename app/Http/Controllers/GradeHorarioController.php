<?php

namespace App\Http\Controllers;

use App\Models\Aula;
use App\Models\AulaSemana;
use App\Models\Classe;
use App\Models\DiaSemana;
use App\Models\Materia;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class GradeHorarioController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $usuario = $request->user();
        $etecId = $usuario->etecId();

        $classes = Classe::with(['ano', 'curso', 'periodo', 'etec'])
            ->when($etecId, fn ($q) => $q->where('id_etec', $etecId))
            ->get();

        $classeSelecionadaId = $usuario->isAluno()
            ? $usuario->aluno->id_classe
            : ($request->integer('id_classe') ?: $classes->first()?->id_classe);

        $grade = [];
        if ($classeSelecionadaId) {
            $grade = AulaSemana::with([
                'diaSemana',
                'aula.primeiraMateria',
                'aula.segundaMateria',
                'aula.terceiraMateria',
                'aula.quartaMateria',
                'aula.quintaMateria',
                'aula.sextaMateria',
            ])
                ->where('id_classe', $classeSelecionadaId)
                ->orderBy('id_dia_semana')
                ->get();
        }

        return response()->json([
            'id_classe' => $classeSelecionadaId,
            'grade' => $grade,
            'dias_semana' => DiaSemana::orderBy('id_dia_semana')->get(),
            'materias' => Materia::orderBy('descritivo')->get(),
            'classes' => $classes,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        abort_unless($request->user()->isCoordenador(), 403);

        $dados = $request->validate([
            'id_classe' => ['required', 'exists:classes,id_classe'],
            'id_dia_semana' => ['required', 'exists:dias_semana,id_dia_semana'],
            'primeira_aula' => ['required', 'exists:materias,id_materia'],
            'segunda_aula' => ['required', 'exists:materias,id_materia'],
            'terceira_aula' => ['required', 'exists:materias,id_materia'],
            'quarta_aula' => ['required', 'exists:materias,id_materia'],
            'quinta_aula' => ['required', 'exists:materias,id_materia'],
            'sexta_aula' => ['required', 'exists:materias,id_materia'],
        ]);

        $aulaSemana = DB::transaction(function () use ($dados) {
            $aula = Aula::create([
                'primeira_aula' => $dados['primeira_aula'],
                'segunda_aula' => $dados['segunda_aula'],
                'terceira_aula' => $dados['terceira_aula'],
                'quarta_aula' => $dados['quarta_aula'],
                'quinta_aula' => $dados['quinta_aula'],
                'sexta_aula' => $dados['sexta_aula'],
            ]);

            return AulaSemana::updateOrCreate(
                [
                    'id_dia_semana' => $dados['id_dia_semana'],
                    'id_classe' => $dados['id_classe'],
                ],
                [
                    'id_aula' => $aula->id_aula,
                ]
            );
        });

        return response()->json([
            'message' => 'Grade horária atualizada com sucesso.',
            'aula_semana' => $aulaSemana->load(['diaSemana', 'aula']),
        ], 201);
    }
}
