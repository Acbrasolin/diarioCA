<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Usuario;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string', 'min:6'],
        ]);

        $usuario = Usuario::with([
            'cargo',
            'aluno.classe.ano',
            'aluno.classe.curso',
            'aluno.classe.periodo',
            'aluno.classe.etec',
            'coordenador.etec',
        ])->where('email', $credentials['email'])->first();

        if (! $usuario || ! Hash::check($credentials['password'], $usuario->senha)) {
            return response()->json([
                'message' => 'E-mail ou senha inválidos.',
            ], 401);
        }

        $token = $usuario->createToken('mobile-app')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => $this->formatUser($usuario),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        /** @var Usuario $usuario */
        $usuario = $request->user()->load([
            'cargo',
            'aluno.classe.ano',
            'aluno.classe.curso',
            'aluno.classe.periodo',
            'aluno.classe.etec',
            'coordenador.etec',
        ]);

        return response()->json([
            'user' => $this->formatUser($usuario),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json(['message' => 'Sessão encerrada.']);
    }

    private function formatUser(Usuario $usuario): array
    {
        $cargoDesc = strtolower($usuario->cargo?->descritivo ?? 'aluno');
        $cargo = str_contains($cargoDesc, 'coord') ? 'coordenador' : 'aluno';

        $localPart = explode('@', $usuario->email)[0] ?? 'usuario';
        $nome = collect(preg_split('/[._-]+/', $localPart))
            ->filter()
            ->map(fn (string $part) => mb_convert_case($part, MB_CASE_TITLE, 'UTF-8'))
            ->implode(' ');

        $classe = $usuario->aluno?->classe;

        return [
            'id' => $usuario->id_usuario,
            'email' => $usuario->email,
            'nome' => $nome ?: $usuario->email,
            'cargo' => $cargo,
            'rm' => $usuario->aluno?->rm,
            'pode_publicar' => (bool) ($usuario->aluno?->pode_publicar ?? false),
            'classe' => $classe ? [
                'id' => $classe->id_classe,
                'nome' => trim(($classe->ano?->descritivo ?? '').' '.($classe->curso?->descritivo ?? '')),
                'curso' => $classe->curso?->descritivo,
                'periodo' => $classe->periodo?->descritivo,
                'ano' => is_numeric($classe->ano?->descritivo)
                    ? (int) $classe->ano->descritivo
                    : null,
            ] : null,
            'etec' => $classe?->etec?->descritivo
                ?? $usuario->coordenador?->etec?->descritivo,
        ];
    }
}
