<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreSolicitacaoEventoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAluno() ?? false;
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
        ];
    }
}
