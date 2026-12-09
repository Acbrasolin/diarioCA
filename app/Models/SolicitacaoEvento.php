<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SolicitacaoEvento extends Model
{
    protected $table = 'solicitacoes_eventos';
    protected $primaryKey = 'id_solicitacao_evento';
    public $timestamps = false;

    protected $fillable = [
        'id_aluno',
        'titulo',
        'descricao',
        'data_evento',
        'hora_inicio',
        'hora_fim',
        'id_classe',
        'id_sala',
        'id_coordenador',
        'id_status',
    ];

    public function sala(): BelongsTo
    {
        return $this->belongsTo(Sala::class, 'id_sala', 'id_sala');
    }

    public function status(): BelongsTo
    {
        return $this->belongsTo(Status::class, 'id_status', 'id_status');
    }
}
