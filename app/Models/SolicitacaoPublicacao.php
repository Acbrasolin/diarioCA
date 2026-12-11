<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Pedido de autorização geral para o aluno propor/publicar eventos.
 * Ao aprovar ou revogar, lembre de atualizar usuario_aluno.pode_publicar.
 */
class SolicitacaoPublicacao extends Model
{
    // A tabela não possui updated_at; data_solicitacao assume o papel de created_at.
    const CREATED_AT = 'data_solicitacao';

    const UPDATED_AT = null;

    protected $table = 'solicitacoes_publicacao';

    protected $primaryKey = 'id_solicitacao';

    protected $fillable = [
        'id_aluno',
        'id_coordenador',
        'id_status',
        'data_solicitacao',
        'data_resposta',
    ];

    protected function casts(): array
    {
        return [
            'data_resposta' => 'datetime',
        ];
    }

    public function aluno(): BelongsTo
    {
        return $this->belongsTo(UsuarioAluno::class, 'id_aluno');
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
