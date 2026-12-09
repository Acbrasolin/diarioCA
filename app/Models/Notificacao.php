<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Notificacao extends Model
{
    protected $table = 'notificacoes';
    protected $primaryKey = 'id_notificacao';
    public $timestamps = false;

    protected $fillable = [
        'id_usuario',
        'titulo',
        'mensagem',
        'visualizada',
    ];

    protected $casts = [
        'visualizada' => 'boolean',
    ];
}
