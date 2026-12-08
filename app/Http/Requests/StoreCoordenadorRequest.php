<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreCoordenadorRequest extends FormRequest
{
    public function authorize(): bool
    {
        return false;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    
    public function rules(): array
    {
        return [
            'email'     => ['required', 'email', 'max:100', 'unique:usuarios,email'],
            'rm'        => ['required', 'string', 'max:7', 'unique:usuario_aluno,rm'],
            'senha'     => ['required', 'min:8', 'confirmed'],
            'id_classe' => ['required', 'exists:classes,id_classe'],
        ];
    }
}
