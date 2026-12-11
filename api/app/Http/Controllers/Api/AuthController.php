<?php

namespace App\Http\Controllers\Api;

use App\Http\Concerns\ValidaCentavos;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    use ValidaCentavos;

    public function register(Request $request): JsonResponse
    {
        $dados = $request->validate([
            'nome' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'string', 'email', 'max:254', 'unique:users,email'],
            'senha' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = User::create([
            'nome' => trim($dados['nome']),
            'email' => mb_strtolower(trim($dados['email'])),
            'senha_hash' => Hash::make($dados['senha']),
        ]);

        return response()->json([
            'user' => $this->usuario($user),
            'token' => $user->createToken('app')->plainTextToken,
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $dados = $request->validate([
            'email' => ['required', 'string', 'email'],
            'senha' => ['required', 'string'],
        ]);

        $user = User::where('email', mb_strtolower(trim($dados['email'])))->first();

        if ($user === null || ! Hash::check($dados['senha'], $user->senha_hash)) {
            throw ValidationException::withMessages([
                'email' => ['E-mail ou senha inválidos.'],
            ]);
        }

        return response()->json([
            'user' => $this->usuario($user),
            'token' => $user->createToken('app')->plainTextToken,
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(null, 204);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json($this->usuario($request->user()));
    }

    public function atualizarRenda(Request $request): JsonResponse
    {
        $user = $request->user();
        $renda = $this->centavos($request, 'renda_mensal_centavos');

        // Campo presente e nulo limpa a renda (renda_informada = false).
        if ($request->has('renda_mensal_centavos') && ($renda === null || $request->input('renda_mensal_centavos') === null)) {
            $user->forceFill(['renda_mensal_centavos' => null, 'renda_atualizada_em' => Carbon::now()])->save();
        } elseif ($renda !== null) {
            $user->forceFill(['renda_mensal_centavos' => $renda, 'renda_atualizada_em' => Carbon::now()])->save();
        }

        return response()->json($this->usuario($user->refresh()));
    }

    /** @return array<string,mixed> */
    private function usuario(User $user): array
    {
        return [
            'id' => $user->id,
            'nome' => $user->nome,
            'email' => $user->email,
            'renda_mensal_centavos' => $user->renda_mensal_centavos,
            'renda_informada' => $user->rendaInformada(),
        ];
    }
}
