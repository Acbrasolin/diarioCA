<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Etec extends Model
{
    protected $table = 'etecs';

    protected $primaryKey = 'id_etec';

    public $timestamps = false;

    protected $fillable = [
        'descritivo',
    ];

    public function classes(): HasMany
    {
        return $this->hasMany(Classe::class, 'id_etec', 'id_etec');
    }

    public function salas(): HasMany
    {
        return $this->hasMany(Sala::class, 'id_etec', 'id_etec');
    }

    public function coordenadores(): HasMany
    {
        return $this->hasMany(UsuarioCoordenador::class, 'id_etec', 'id_etec');
    }
}
