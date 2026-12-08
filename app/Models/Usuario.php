<?php

namespace App\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;
use App\Models\UsuarioCoordenador;

class Usuario extends Authenticatable
{
    protected $table = 'usuarios';
    protected $primaryKey = 'id_usuario';
    public $timestamps = false;

    protected $fillable = ['email', 'senha', 'data_criacao', 'id_cargo'];
    protected $hidden = ['senha'];

    protected function casts(): array
    {
        return ['senha' => 'hashed'];
    }

    public function getAuthPassword()
    {
        return $this->senha;
    }

    // a tabela não tem remember_token
    public function getRememberTokenName()
    {
        return '';
    }

    public function aluno()
    {
        return $this->hasOne(UsuarioAluno::class, 'id_usuario', 'id_usuario');
    }

    public function coordenador()
    {
        return $this->hasOne(UsuarioCoordenador::class, 'id_usuario', 'id_usuario');
    }

    public function isCoordenadorGeral(): bool
    {
        return $this->coordenador?->id_curso === null && $this->coordenador !== null;
    }
}