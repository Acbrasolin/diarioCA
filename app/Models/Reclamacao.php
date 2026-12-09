<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Reclamacao extends Model
{
    protected $table = 'reclamacoes';
    protected $primaryKey = 'id_reclamacao';
    public $timestamps = false;

    protected $fillable = [
        'id_usuario',
        'id_categoria',
        'id_coordenador',
        'descricao',
        'resposta',
        'id_status',
    ];

    public function categoria(): BelongsTo
    {
        return $this->belongsTo(CategoriaReclamacao::class, 'id_categoria', 'id_categoria');
    }

    public function status(): BelongsTo
    {
        return $this->belongsTo(Status::class, 'id_status', 'id_status');
    }
}
