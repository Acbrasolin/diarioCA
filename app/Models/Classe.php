<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Classe extends Model
{
    protected $fillable = ['id_ano', 'id_curso', 'id_periodo', 'id_etec'];
    
    public function ano()     { return $this->belongsTo(Ano::class, 'id_ano', 'id_ano'); }
    public function curso()   { return $this->belongsTo(Curso::class, 'id_curso', 'id_curso'); }
    public function periodo() { return $this->belongsTo(Periodo::class, 'id_periodo', 'id_periodo'); }
    public function etec()    { return $this->belongsTo(Etec::class, 'id_etec', 'id_etec'); }

    public function getRotuloAttribute(): string
    {
        return "{$this->ano->descritivo} - {$this->curso->descritivo} ({$this->periodo->descritivo}) - {$this->etec->descritivo}";
    }
}