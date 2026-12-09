<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginRequest;
use App\Models\Usuario;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(LoginRequest $request): JsonResponse
    {
        $dados = $request->validated();

        $usuario = Usuario::with([
            'cargo',
            'aluno.classe.ano',
            'aluno.classe.curso',
            'aluno.classe.periodo',
            'aluno.classe.etec',
            'coordenador.etec',
            'coordenador.curso',
        ])->where('email', $dados['email'])->first();

        if (! $usuario || ! Hash::check($dados['senha'], $usuario->senha)) {
            return response()->json([
                'message' => 'E-mail ou senha inválidos.',
            ], 401);
        }

        $token = $usuario->createToken('diario-ca')->plainTextToken;

        return response()->json([
            'token' => $token,
            'usuario' => $usuario,
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(
            $request->user()->load([
                'cargo',
                'aluno.classe.ano',
                'aluno.classe.curso',
                'aluno.classe.periodo',
                'aluno.classe.etec',
                'coordenador.etec',
                'coordenador.curso',
            ])
        );
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Sessão encerrada com sucesso.',
        ]);
    }
}
