<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\Usuario;
use App\Models\Classe;

class UsuarioAluno extends Model
{
    protected $table = 'usuario_aluno';
    protected $primaryKey = 'id_aluno';
    public $timestamps = false;

    protected $fillable = ['rm', 'id_usuario', 'id_classe', 'pode_publicar'];

    public function usuario()
    {
        return $this->belongsTo(Usuario::class, 'id_usuario', 'id_usuario');
    }

    public function classe()
    {
        return $this->belongsTo(Classe::class, 'id_classe', 'id_classe');
    }
}