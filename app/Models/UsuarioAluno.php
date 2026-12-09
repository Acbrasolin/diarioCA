<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UsuarioAluno extends Model
{
    protected $table = 'usuario_aluno';

    protected $primaryKey = 'id_aluno';

    public $timestamps = false;

    protected $fillable = [
        'rm',
        'id_usuario',
        'id_classe',
        'pode_publicar',
    ];

    protected $casts = [
        'pode_publicar' => 'boolean',
    ];

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'id_usuario', 'id_usuario');
    }

    public function classe(): BelongsTo
    {
        return $this->belongsTo(Classe::class, 'id_classe', 'id_classe');
    }
}
