<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CategoriaReclamacao extends Model
{
    protected $table = 'categorias_reclamacoes';
    protected $primaryKey = 'id_categoria';
    public $timestamps = false;
    protected $fillable = ['descritivo'];
}
