<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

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
        'representante',
    ];

    protected function casts(): array
    {
        return [
            'pode_publicar' => 'boolean',
            'representante' => 'boolean',
        ];
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'id_usuario', 'id_usuario');
    }

    public function classe(): BelongsTo
    {
        return $this->belongsTo(Classe::class, 'id_classe', 'id_classe');
    }

    public function inscricoes(): HasMany
    {
        return $this->hasMany(InscricaoEvento::class, 'id_aluno', 'id_aluno');
    }

    public function eventos(): BelongsToMany
    {
        return $this->belongsToMany(Evento::class, 'inscricao_eventos', 'id_aluno', 'id_evento')
            ->withPivot('id_inscricao', 'id_status', 'data_inscricao');
    }

    public function solicitacoesPublicacao(): HasMany
    {
        return $this->hasMany(SolicitacaoPublicacao::class, 'id_aluno', 'id_aluno');
    }

    public function solicitacoesEventos(): HasMany
    {
        return $this->hasMany(SolicitacaoEvento::class, 'id_aluno', 'id_aluno');
    }
}
