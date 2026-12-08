<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Sequência de seis matérias que compõe a grade de um dia.
 * Cada coluna (primeira_aula ... sexta_aula) guarda o id_materia da posição.
 */
class Aula extends Model
{
    protected $table = 'aulas';

    protected $primaryKey = 'id_aula';

    public $timestamps = false;

    protected $fillable = [
        'primeira_aula',
        'segunda_aula',
        'terceira_aula',
        'quarta_aula',
        'quinta_aula',
        'sexta_aula',
    ];

    public function primeiraMateria(): BelongsTo
    {
        return $this->belongsTo(Materia::class, 'primeira_aula');
    }

    public function segundaMateria(): BelongsTo
    {
        return $this->belongsTo(Materia::class, 'segunda_aula');
    }

    public function terceiraMateria(): BelongsTo
    {
        return $this->belongsTo(Materia::class, 'terceira_aula');
    }

    public function quartaMateria(): BelongsTo
    {
        return $this->belongsTo(Materia::class, 'quarta_aula');
    }

    public function quintaMateria(): BelongsTo
    {
        return $this->belongsTo(Materia::class, 'quinta_aula');
    }

    public function sextaMateria(): BelongsTo
    {
        return $this->belongsTo(Materia::class, 'sexta_aula');
    }

    public function aulasSemana(): HasMany
    {
        return $this->hasMany(AulaSemana::class, 'id_aula');
    }
}
