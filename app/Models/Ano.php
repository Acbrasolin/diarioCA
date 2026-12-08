<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Ano extends Model
{
    protected $table = 'anos';
    protected $primaryKey = 'id_ano';
    public $timestamps = false;

    protected $fillable = [
        'descritivo',
    ];
}
