<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Catálogo de estados compartilhado entre inscrições, solicitações e reclamações.
 * As constantes seguem os ids dos INSERTs da documentação.
 */
class Status extends Model
{
    public const PENDENTE = 1;

    public const APROVADO = 2;

    public const RECUSADO = 3;

    public const CANCELADO = 4;

    public const CONCLUIDO = 5;

    protected $table = 'status';

    protected $primaryKey = 'id_status';

    public $timestamps = false;

    protected $fillable = [
        'descritivo',
    ];

    public function inscricoes(): HasMany
    {
        return $this->hasMany(InscricaoEvento::class, 'id_status');
    }

    public function solicitacoesPublicacao(): HasMany
    {
        return $this->hasMany(SolicitacaoPublicacao::class, 'id_status');
    }

    public function solicitacoesEventos(): HasMany
    {
        return $this->hasMany(SolicitacaoEvento::class, 'id_status');
    }

    public function reclamacoes(): HasMany
    {
        return $this->hasMany(Reclamacao::class, 'id_status');
    }
}
