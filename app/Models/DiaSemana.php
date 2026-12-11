<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DiaSemana extends Model
{
    protected $table = 'dias_semana';

    protected $primaryKey = 'id_dia_semana';

    public $timestamps = false;

    protected $fillable = [
        'descritivo',
    ];

    public function aulasSemana(): HasMany
    {
        return $this->hasMany(AulaSemana::class, 'id_dia_semana');
    }
}
