<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Reclamacao extends Model
{
    // A tabela não possui updated_at; data_criacao assume o papel de created_at.
    const CREATED_AT = 'data_criacao';

    const UPDATED_AT = null;

    protected $table = 'reclamacoes';

    protected $primaryKey = 'id_reclamacao';

    protected $fillable = [
        'id_usuario',
        'id_categoria',
        'id_coordenador',
        'descricao',
        'resposta',
        'arquivo',
        'id_status',
    ];

    protected $appends = ['arquivo_url'];

    protected function arquivoUrl(): Attribute
    {
        return Attribute::get(fn () => $this->arquivo ? '/storage/'.ltrim($this->arquivo, '/') : null);
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'id_usuario');
    }

    public function categoria(): BelongsTo
    {
        return $this->belongsTo(CategoriaReclamacao::class, 'id_categoria');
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
