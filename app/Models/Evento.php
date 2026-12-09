<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Evento extends Model
{
    protected $table = 'eventos';
    protected $primaryKey = 'id_evento';
    public $timestamps = false;

    protected $fillable = [
        'titulo',
        'descricao',
        'data_evento',
        'hora_inicio',
        'hora_fim',
        'id_classe',
        'id_sala',
        'id_usuario_criador',
        'id_coordenador',
        'letivo',
    ];

    protected $casts = [
        'letivo' => 'boolean',
    ];

    public function classe(): BelongsTo
    {
        return $this->belongsTo(Classe::class, 'id_classe', 'id_classe');
    }

    public function sala(): BelongsTo
    {
        return $this->belongsTo(Sala::class, 'id_sala', 'id_sala');
    }

    public function criador(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'id_usuario_criador', 'id_usuario');
    }

    public function inscricoes(): HasMany
    {
        return $this->hasMany(InscricaoEvento::class, 'id_evento', 'id_evento');
    }
}
