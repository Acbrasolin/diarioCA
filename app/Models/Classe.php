<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Classe extends Model
{
    protected $table = 'classes';

    protected $primaryKey = 'id_classe';

    public $timestamps = false;

    protected $fillable = [
        'id_ano',
        'id_curso',
        'id_periodo',
        'id_etec',
    ];

    public function ano(): BelongsTo
    {
        return $this->belongsTo(Ano::class, 'id_ano', 'id_ano');
    }

    public function curso(): BelongsTo
    {
        return $this->belongsTo(Curso::class, 'id_curso', 'id_curso');
    }

    public function periodo(): BelongsTo
    {
        return $this->belongsTo(Periodo::class, 'id_periodo', 'id_periodo');
    }

    public function etec(): BelongsTo
    {
        return $this->belongsTo(Etec::class, 'id_etec', 'id_etec');
    }

    public function alunos(): HasMany
    {
        return $this->hasMany(UsuarioAluno::class, 'id_classe', 'id_classe');
    }

    public function eventos(): HasMany
    {
        return $this->hasMany(Evento::class, 'id_classe', 'id_classe');
    }

    public function aulasSemana(): HasMany
    {
        return $this->hasMany(AulaSemana::class, 'id_classe', 'id_classe');
    }

    public function solicitacoesEventos(): HasMany
    {
        return $this->hasMany(SolicitacaoEvento::class, 'id_classe', 'id_classe');
    }

    public function getRotuloAttribute(): string
    {
        return "{$this->ano->descritivo} - {$this->curso->descritivo} ({$this->periodo->descritivo}) - {$this->etec->descritivo}";
    }
}
