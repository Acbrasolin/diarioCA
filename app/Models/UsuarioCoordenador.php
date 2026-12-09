<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UsuarioCoordenador extends Model
{
    protected $table = 'usuario_coordenador';

    protected $primaryKey = 'id_coordenador';

    public $timestamps = false;

    protected $fillable = [
        'id_usuario',
        'id_curso',
        'id_etec',
    ];

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'id_usuario', 'id_usuario');
    }

    public function etec(): BelongsTo
    {
        return $this->belongsTo(Etec::class, 'id_etec', 'id_etec');
    }
}
