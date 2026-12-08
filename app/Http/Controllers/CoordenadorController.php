<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreCoordenadorRequest;
use App\Models\Cargo;
use App\Models\Curso;
use App\Models\Etec;
use App\Models\Usuario;
use App\Models\UsuarioCoordenador;

class CoordenadorController extends Controller
{
    public function create()
    {
        abort_unless(auth()->user()->isCoordenadorGeral(), 403);

        return view('coordenadores.create', [
            'etecs'  => Etec::all(),
            'cursos' => Curso::all(),
        ]);
    }

    public function store(StoreCoordenadorRequest $request)
    {
        abort_unless(auth()->user()->isCoordenadorGeral(), 403);

        DB::transaction(function () use ($request) {
            $usuario = Usuario::create([
                'email' => $request->email,
                'senha' => $request->senha, // o cast 'hashed' faz o hash
                'data_criacao' => now(),
                'id_cargo' => Cargo::where('descritivo', 'Coordenador')->value('id_cargo'),
            ]);

            $usuario->coordenador()->create([
                'id_curso' => $request->id_curso,
                'id_etec'  => $request->id_etec,
            ]);
        });

        return redirect()->route('coordenadores.create')
            ->with('status', 'Coordenador cadastrado.');
    }
}