<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CategoriaReclamacao extends Model
{
    protected $table = 'categorias_reclamacoes';

    protected $primaryKey = 'id_categoria';

    public $timestamps = false;

    protected $fillable = [
        'descritivo',
    ];

    public function reclamacoes(): HasMany
    {
        return $this->hasMany(Reclamacao::class, 'id_categoria');
    }
}
