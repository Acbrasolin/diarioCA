<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Http\Requests\StoreAlunoRequest;
use App\Models\Usuario;
use App\Models\Cargo;
use App\Models\Classe;

class AlunoController extends Controller
{
    public function create()
    {
        $classes = Classe::with(['ano', 'curso', 'periodo', 'etec'])->get();

        return view('alunos.create', compact('classes'));
    }

    public function store(StoreAlunoRequest $request)
    {
        DB::transaction(function () use ($request) {
            $usuario = Usuario::create([
                'email' => $request->email,
                'senha' => $request->senha,
                'data_criacao' => now(),
                'id_cargo' => Cargo::where('descritivo', 'Aluno')->value('id_cargo'),
            ]);

            $usuario->aluno()->create([
                'rm' => $request->rm,
                'id_classe' => $request->id_classe,
                'pode_publicar' => false,
            ]);
        });

        return redirect()->route('login')->with('status', 'Cadastro realizado. Faça login.');
    }
}
