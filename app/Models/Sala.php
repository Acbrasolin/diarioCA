<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Sala extends Model
{
    protected $table = 'salas';

    protected $primaryKey = 'id_sala';

    public $timestamps = false;

    protected $fillable = [
        'descritivo',
        'id_etec',
    ];

    public function etec(): BelongsTo
    {
        return $this->belongsTo(Etec::class, 'id_etec');
    }

    public function eventos(): HasMany
    {
        return $this->hasMany(Evento::class, 'id_sala');
    }

    public function solicitacoesEventos(): HasMany
    {
        return $this->hasMany(SolicitacaoEvento::class, 'id_sala');
    }
}
