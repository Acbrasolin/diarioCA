<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreAlunoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'email' => strtolower(trim((string) $this->input('email'))),
            'rm' => trim((string) $this->input('rm')),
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
                'regex:/^[a-zA-Z0-9._%+-]+@aluno\.cps\.sp\.gov\.br$/i',
                'unique:usuarios,email',
            ],
            'rm' => [
                'required',
                'string',
                'digits_between:1,7',
                'unique:usuario_aluno,rm',
            ],
            'senha' => ['required', 'string', 'min:6', 'confirmed'],
            'id_classe' => ['required', 'exists:classes,id_classe'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'email.regex' => 'O e-mail do aluno deve terminar com @aluno.cps.sp.gov.br.',
            'rm.digits_between' => 'O RM deve conter apenas números, com no máximo 7 dígitos.',
        ];
    }
}
