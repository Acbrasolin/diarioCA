<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Periodo extends Model
{
    protected $table = 'periodos';

    protected $primaryKey = 'id_periodo';

    public $timestamps = false;

    protected $fillable = [
        'descritivo',
    ];

    public function classes(): HasMany
    {
        return $this->hasMany(Classe::class, 'id_periodo', 'id_periodo');
    }
}
