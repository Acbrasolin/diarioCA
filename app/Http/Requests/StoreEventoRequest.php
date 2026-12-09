<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreEventoRequest extends FormRequest
{
    public function authorize(): bool
    {
        $usuario = $this->user();

        return $usuario !== null
            && ($usuario->isCoordenador() || ($usuario->aluno?->pode_publicar ?? false));
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'titulo' => ['required', 'string', 'max:100'],
            'descricao' => ['nullable', 'string'],
            'data_evento' => ['required', 'date'],
            'hora_inicio' => ['nullable', 'date_format:H:i'],
            'hora_fim' => ['nullable', 'date_format:H:i', 'after:hora_inicio'],
            'id_classe' => ['nullable', 'exists:classes,id_classe'],
            'id_sala' => ['nullable', 'exists:salas,id_sala'],
            'letivo' => ['sometimes', 'boolean'],
        ];
    }
}
