<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Inscrição de um aluno em um evento já confirmado.
 * Há UNIQUE (id_evento, id_aluno) no banco.
 */
class InscricaoEvento extends Model
{
    // A tabela não possui updated_at; data_inscricao assume o papel de created_at.
    const CREATED_AT = 'data_inscricao';

    const UPDATED_AT = null;

    protected $table = 'inscricao_eventos';

    protected $primaryKey = 'id_inscricao';

    protected $fillable = [
        'id_evento',
        'id_aluno',
        'id_status',
        'data_inscricao',
    ];

    public function evento(): BelongsTo
    {
        return $this->belongsTo(Evento::class, 'id_evento');
    }

    public function aluno(): BelongsTo
    {
        return $this->belongsTo(UsuarioAluno::class, 'id_aluno');
    }

    public function status(): BelongsTo
    {
        return $this->belongsTo(Status::class, 'id_status');
    }
}
