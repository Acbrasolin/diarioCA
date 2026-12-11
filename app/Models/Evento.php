<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Eventos confirmados/aprovados exibidos no calendário.
 */
class Evento extends Model
{
    protected $table = 'eventos';

    protected $primaryKey = 'id_evento';

    public $timestamps = false;

    protected $fillable = [
        'titulo',
        'descricao',
        'data_evento',
        'hora_inicio',
        'hora_fim',
        'id_classe',
        'id_sala',
        'id_usuario_criador',
        'id_coordenador',
        'letivo',
    ];

    protected function casts(): array
    {
        return [
            'data_evento' => 'date:Y-m-d',
            'letivo' => 'boolean',
        ];
    }

    /**
     * Turma relacionada. Null indica evento geral.
     */
    public function classe(): BelongsTo
    {
        return $this->belongsTo(Classe::class, 'id_classe');
    }

    public function sala(): BelongsTo
    {
        return $this->belongsTo(Sala::class, 'id_sala');
    }

    public function criador(): BelongsTo
    {
        return $this->belongsTo(Usuario::class, 'id_usuario_criador');
    }

    public function coordenador(): BelongsTo
    {
        return $this->belongsTo(UsuarioCoordenador::class, 'id_coordenador');
    }

    public function inscricoes(): HasMany
    {
        return $this->hasMany(InscricaoEvento::class, 'id_evento');
    }

    /**
     * Alunos inscritos (N:N via inscricao_eventos).
     */
    public function alunos(): BelongsToMany
    {
        return $this->belongsToMany(UsuarioAluno::class, 'inscricao_eventos', 'id_evento', 'id_aluno')
            ->withPivot('id_inscricao', 'id_status', 'data_inscricao');
    }
}
