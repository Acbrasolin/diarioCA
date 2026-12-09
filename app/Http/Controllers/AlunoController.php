<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreAlunoRequest;
use App\Models\Cargo;
use App\Models\Classe;
use App\Models\Usuario;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class AlunoController extends Controller
{
    public function classes(): JsonResponse
    {
        $classes = Classe::with(['ano', 'curso', 'periodo', 'etec'])->get();

        return response()->json($classes);
    }

    public function store(StoreAlunoRequest $request): JsonResponse
    {
        $usuario = DB::transaction(function () use ($request) {
            $idCargo = Cargo::where('descritivo', 'Aluno')->value('id_cargo') ?? Cargo::ALUNO;

            $usuario = Usuario::create([
                'email' => $request->email,
                'senha' => $request->senha,
                'data_criacao' => now(),
                'id_cargo' => $idCargo,
            ]);

            $usuario->aluno()->create([
                'rm' => $request->rm,
                'id_classe' => $request->id_classe,
                'pode_publicar' => false,
            ]);

            return $usuario->load(['cargo', 'aluno.classe.ano', 'aluno.classe.curso', 'aluno.classe.periodo', 'aluno.classe.etec']);
        });

        return response()->json([
            'message' => 'Cadastro realizado com sucesso.',
            'usuario' => $usuario,
        ], 201);
    }
}
