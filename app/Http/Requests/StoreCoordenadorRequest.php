<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreCoordenadorRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isCoordenadorGeral() ?? false;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'email' => strtolower(trim((string) $this->input('email'))),
        ]);
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'email' => [
                'required',
                'email',
                'max:100',
                'regex:/^[a-zA-Z0-9._%+-]+@cps\.sp\.gov\.br$/i',
                'unique:usuarios,email',
            ],
            'senha' => ['required', 'string', 'min:6', 'confirmed'],
            'id_etec' => ['required', 'exists:etecs,id_etec'],
            'id_curso' => ['nullable', 'exists:cursos,id_curso'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'email.regex' => 'O e-mail do coordenador deve terminar com @cps.sp.gov.br.',
        ];
    }
}
