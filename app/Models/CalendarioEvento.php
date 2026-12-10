<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CalendarioEvento extends Model
{
    protected $table = 'calendario_eventos';

    protected $primaryKey = 'id_calendario_evento';

    protected $fillable = [
        'titulo',
        'descricao',
        'data_evento',
        'hora_inicio',
        'hora_fim',
        'tipo',
        'id_usuario',
        'id_classe',
    ];

    protected function casts(): array
    {
        return [
            'data_evento' => 'date:Y-m-d',
        ];
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'id_usuario', 'id_usuario');
    }

    public function classe(): BelongsTo
    {
        return $this->belongsTo(Classe::class, 'id_classe', 'id_classe');
    }
}

