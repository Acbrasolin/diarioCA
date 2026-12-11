<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Proposta de evento ainda em análise pela coordenação.
 */
class SolicitacaoEvento extends Model
{
    // A tabela não possui updated_at; data_solicitacao assume o papel de created_at.
    const CREATED_AT = 'data_solicitacao';

    const UPDATED_AT = null;

    protected $table = 'solicitacoes_eventos';

    protected $primaryKey = 'id_solicitacao_evento';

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
        'data_solicitacao',
    ];

    protected function casts(): array
    {
        return [
            'data_evento' => 'date:Y-m-d',
        ];
    }

    public function aluno(): BelongsTo
    {
        return $this->belongsTo(UsuarioAluno::class, 'id_aluno');
    }

    public function classe(): BelongsTo
    {
        return $this->belongsTo(Classe::class, 'id_classe');
    }

    public function sala(): BelongsTo
    {
        return $this->belongsTo(Sala::class, 'id_sala');
    }

    public function coordenador(): BelongsTo
    {
        return $this->belongsTo(UsuarioCoordenador::class, 'id_coordenador');
    }

    public function status(): BelongsTo
    {
        return $this->belongsTo(Status::class, 'id_status');
    }
}
