<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class Usuario extends Authenticatable
{
    use HasApiTokens, Notifiable;

    protected $table = 'usuarios';

    protected $primaryKey = 'id_usuario';

    public $timestamps = false;

    protected $fillable = [
        'email',
        'senha',
        'id_cargo',
    ];

    protected $hidden = [
        'senha',
    ];

    public function getAuthPassword(): string
    {
        return $this->senha;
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
}
