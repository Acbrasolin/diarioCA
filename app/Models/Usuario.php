<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;

class Usuario extends Authenticatable
{
    use HasApiTokens;

    const CREATED_AT = 'data_criacao';

    const UPDATED_AT = null;

    protected $table = 'usuarios';

    protected $primaryKey = 'id_usuario';

    protected $fillable = [
        'email',
        'senha',
        'data_criacao',
        'id_cargo',
    ];

    protected $hidden = [
        'senha',
    ];

    protected function casts(): array
    {
        return [
            'senha' => 'hashed',
            'data_criacao' => 'datetime',
        ];
    }

    public function getAuthPassword(): string
    {
        return $this->senha;
    }

    public function getRememberTokenName(): string
    {
        return '';
    }

    public function cargo(): BelongsTo
    {
        return $this->belongsTo(Cargo::class, 'id_cargo', 'id_cargo');
    }

    public function aluno(): HasOne
    {
        return $this->hasOne(UsuarioAluno::class, 'id_usuario', 'id_usuario');
    }

    public function coordenador(): HasOne
    {
        return $this->hasOne(UsuarioCoordenador::class, 'id_usuario', 'id_usuario');
    }

    public function notificacoes(): HasMany
    {
        return $this->hasMany(Notificacao::class, 'id_usuario', 'id_usuario');
    }

    public function reclamacoes(): HasMany
    {
        return $this->hasMany(Reclamacao::class, 'id_usuario', 'id_usuario');
    }

    public function eventosCriados(): HasMany
    {
        return $this->hasMany(Evento::class, 'id_usuario_criador', 'id_usuario');
    }

    public function isAluno(): bool
    {
        return $this->aluno !== null;
    }

    public function isCoordenador(): bool
    {
        return $this->coordenador !== null;
    }

    public function isCoordenadorGeral(): bool
    {
        return $this->coordenador !== null && $this->coordenador->id_curso === null;
    }

    public function etecId(): ?int
    {
        if ($this->coordenador !== null) {
            return $this->coordenador->id_etec;
        }

        return $this->aluno?->classe?->id_etec;
    }
}
