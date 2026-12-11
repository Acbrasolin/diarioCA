<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Associa uma sequência de aulas a um dia da semana e a uma turma.
 */
class AulaSemana extends Model
{
    protected $table = 'aulas_semana';

    protected $primaryKey = 'id_aulas_semana';

    public $timestamps = false;

    protected $fillable = [
        'id_aula',
        'id_dia_semana',
        'id_classe',
    ];

    public function aula(): BelongsTo
    {
        return $this->belongsTo(Aula::class, 'id_aula');
    }

    public function diaSemana(): BelongsTo
    {
        return $this->belongsTo(DiaSemana::class, 'id_dia_semana');
    }

    public function classe(): BelongsTo
    {
        return $this->belongsTo(Classe::class, 'id_classe');
    }
}
