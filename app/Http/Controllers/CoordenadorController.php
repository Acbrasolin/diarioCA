<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreCoordenadorRequest;
use App\Models\Cargo;
use App\Models\Curso;
use App\Models\Etec;
use App\Models\Usuario;
use App\Models\UsuarioCoordenador;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class CoordenadorController extends Controller
{
    public function index(): JsonResponse
    {
        abort_unless(auth()->user()->isCoordenadorGeral(), 403);

        $coordenadores = UsuarioCoordenador::with(['usuario', 'etec', 'curso'])
            ->orderBy('id_coordenador')
            ->get();

        return response()->json($coordenadores);
    }

    public function catalogos(): JsonResponse
    {
        abort_unless(auth()->user()->isCoordenadorGeral(), 403);

        return response()->json([
            'etecs' => Etec::orderBy('descritivo')->get(),
            'cursos' => Curso::orderBy('descritivo')->get(),
        ]);
    }

    public function store(StoreCoordenadorRequest $request): JsonResponse
    {
        abort_unless(auth()->user()->isCoordenadorGeral(), 403);

        $usuario = DB::transaction(function () use ($request) {
            $idCargo = Cargo::where('descritivo', 'Coordenador')->value('id_cargo') ?? Cargo::COORDENADOR;

            $usuario = Usuario::create([
                'email' => $request->email,
                'senha' => $request->senha,
                'data_criacao' => now(),
                'id_cargo' => $idCargo,
            ]);

            $usuario->coordenador()->create([
                'id_curso' => $request->id_curso ?: null,
                'id_etec' => $request->id_etec,
            ]);

            return $usuario->load(['cargo', 'coordenador.etec', 'coordenador.curso']);
        });

        return response()->json([
            'message' => 'Coordenador cadastrado com sucesso.',
            'usuario' => $usuario,
        ], 201);
    }
}
