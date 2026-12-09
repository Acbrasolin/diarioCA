<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class UsuarioCoordenador extends Model
{
    protected $table = 'usuario_coordenador';

    protected $primaryKey = 'id_coordenador';

    public $timestamps = false;

    protected $fillable = [
        'id_usuario',
        'id_curso',
        'id_etec',
    ];

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'id_usuario', 'id_usuario');
    }

    public function curso(): BelongsTo
    {
        return $this->belongsTo(Curso::class, 'id_curso', 'id_curso');
    }

    public function etec(): BelongsTo
    {
        return $this->belongsTo(Etec::class, 'id_etec', 'id_etec');
    }

    public function eventos(): HasMany
    {
        return $this->hasMany(Evento::class, 'id_coordenador', 'id_coordenador');
    }

    public function solicitacoesPublicacao(): HasMany
    {
        return $this->hasMany(SolicitacaoPublicacao::class, 'id_coordenador', 'id_coordenador');
    }

    public function solicitacoesEventos(): HasMany
    {
        return $this->hasMany(SolicitacaoEvento::class, 'id_coordenador', 'id_coordenador');
    }

    public function reclamacoes(): HasMany
    {
        return $this->hasMany(Reclamacao::class, 'id_coordenador', 'id_coordenador');
    }

    public function isGeral(): bool
    {
        return $this->id_curso === null;
    }
}
