<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Ano extends Model
{
    protected $table = 'anos';

    protected $primaryKey = 'id_ano';

    public $timestamps = false;

    protected $fillable = [
        'descritivo',
    ];

    public function classes(): HasMany
    {
        return $this->hasMany(Classe::class, 'id_ano', 'id_ano');
    }
}
