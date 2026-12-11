<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Cargo extends Model
{
    public const COORDENADOR = 1;

    public const ALUNO = 2;

    protected $table = 'cargos';

    protected $primaryKey = 'id_cargo';

    public $timestamps = false;

    protected $fillable = [
        'descritivo',
    ];

    public function usuarios(): HasMany
    {
        return $this->hasMany(Usuario::class, 'id_cargo', 'id_cargo');
    }
}
