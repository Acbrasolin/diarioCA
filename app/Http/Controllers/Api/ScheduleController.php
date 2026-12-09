<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AulaSemana;
use App\Models\Usuario;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ScheduleController extends Controller
{
    private const SLOTS = [
        'primeiraMateria' => ['07:30', '08:20'],
        'segundaMateria' => ['08:20', '09:10'],
        'terceiraMateria' => ['09:30', '10:20'],
        'quartaMateria' => ['10:20', '11:10'],
        'quintaMateria' => ['11:10', '12:00'],
        'sextaMateria' => ['12:00', '12:50'],
    ];

    public function week(Request $request): JsonResponse
    {
        /** @var Usuario $usuario */
        $usuario = $request->user()->load('aluno');
        $classeId = $usuario->aluno?->id_classe;

        $query = AulaSemana::with([
            'diaSemana',
            'aula.primeiraMateria',
            'aula.segundaMateria',
            'aula.terceiraMateria',
            'aula.quartaMateria',
            'aula.quintaMateria',
            'aula.sextaMateria',
        ])->orderBy('id_dia_semana');

        if ($classeId) {
            $query->where('id_classe', $classeId);
        }

        $items = [];
        $counter = 1;

        foreach ($query->get() as $registro) {
            $aula = $registro->aula;
            if (! $aula) {
                continue;
            }
            foreach (self::SLOTS as $relation => [$start, $end]) {
                $materia = $aula->{$relation};
                if (! $materia) {
                    continue;
                }
                $items[] = [
                    'id' => $counter++,
                    'dia_semana_id' => $registro->id_dia_semana,
                    'dia_semana' => $registro->diaSemana?->descritivo ?? '',
                    'materia' => $materia->descritivo,
                    'hora_inicio' => $start,
                    'hora_fim' => $end,
                    'sala' => null,
                ];
            }
        }

        return response()->json(['data' => $items]);
    }
}
