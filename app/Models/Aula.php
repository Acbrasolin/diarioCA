<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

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
        return $this->belongsTo(Materia::class, 'primeira_aula', 'id_materia');
    }

    public function segundaMateria(): BelongsTo
    {
        return $this->belongsTo(Materia::class, 'segunda_aula', 'id_materia');
    }

    public function terceiraMateria(): BelongsTo
    {
        return $this->belongsTo(Materia::class, 'terceira_aula', 'id_materia');
    }

    public function quartaMateria(): BelongsTo
    {
        return $this->belongsTo(Materia::class, 'quarta_aula', 'id_materia');
    }

    public function quintaMateria(): BelongsTo
    {
        return $this->belongsTo(Materia::class, 'quinta_aula', 'id_materia');
    }

    public function sextaMateria(): BelongsTo
    {
        return $this->belongsTo(Materia::class, 'sexta_aula', 'id_materia');
    }
}
