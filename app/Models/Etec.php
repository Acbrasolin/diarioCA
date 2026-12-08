<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Etec extends Model
{
    protected $table = 'etecs';
    protected $primaryKey = 'id_etec';
    public $timestamps = false;

    protected $fillable = [
        'descritivo',
    ];
}