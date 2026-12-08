<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\Usuario;
use App\Models\Curso;
use App\Models\Etec;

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

    public function usuario()
    {
        return $this->belongsTo(Usuario::class, 'id_usuario', 'id_usuario');
    }

    public function curso()
    {
        return $this->belongsTo(Curso::class, 'id_curso', 'id_curso');
    }

    public function etec()
    {
        return $this->belongsTo(Etec::class, 'id_etec', 'id_etec');
    }
}