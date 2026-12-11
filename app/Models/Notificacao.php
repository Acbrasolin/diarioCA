<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Notificacao extends Model
{
    // A tabela não possui updated_at; data_criacao assume o papel de created_at.
    const CREATED_AT = 'data_criacao';

    const UPDATED_AT = null;

    protected $table = 'notificacoes';

    protected $primaryKey = 'id_notificacao';

    protected $fillable = [
        'id_usuario',
        'titulo',
        'mensagem',
        'visualizada',
    ];

    protected function casts(): array
    {
        return [
            'visualizada' => 'boolean',
        ];
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'id_usuario');
    }
}
