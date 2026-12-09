<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Curso extends Model
{
    protected $table = 'cursos';

    protected $primaryKey = 'id_curso';

    public $timestamps = false;

    protected $fillable = [
        'sigla',
        'descritivo',
    ];

    public function classes(): HasMany
    {
        return $this->hasMany(Classe::class, 'id_curso', 'id_curso');
    }

    public function materias(): HasMany
    {
        return $this->hasMany(Materia::class, 'id_curso', 'id_curso');
    }

    public function coordenadores(): HasMany
    {
        return $this->hasMany(UsuarioCoordenador::class, 'id_curso', 'id_curso');
    }
}
