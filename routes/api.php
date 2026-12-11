<?php

use App\Http\Controllers\AlunoController;
use App\Http\Controllers\Api\AuthController as MobileAuthController;
use App\Http\Controllers\Api\ComplaintController;
use App\Http\Controllers\Api\EventController as MobileEventController;
use App\Http\Controllers\Api\NotificationController as MobileNotificationController;
use App\Http\Controllers\Api\ReservationController;
use App\Http\Controllers\Api\ScheduleController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CalendarioController;
use App\Http\Controllers\CoordenadorController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\EventoController;
use App\Http\Controllers\GradeHorarioController;
use App\Http\Controllers\InscricaoEventoController;
use App\Http\Controllers\NotificacaoController;
use App\Http\Controllers\ReclamacaoController;
use App\Http\Controllers\SalaController;
use App\Http\Controllers\SolicitacaoEventoController;
use App\Http\Controllers\SolicitacaoPublicacaoController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Rotas públicas (autenticação e cadastro de aluno)
Route::post('/login', [AuthController::class, 'login']);
Route::get('/cadastro/classes', [AlunoController::class, 'classes']);
Route::post('/cadastro', [AlunoController::class, 'store']);

// Rotas protegidas via Sanctum (portal web)
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);

    // Tela principal (Dashboard)
    Route::get('/inicio', [DashboardController::class, 'index']);

    // Coordenadores (apenas coordenador geral)
    Route::get('/coordenadores', [CoordenadorController::class, 'index']);
    Route::get('/coordenadores/catalogos', [CoordenadorController::class, 'catalogos']);
    Route::post('/coordenadores', [CoordenadorController::class, 'store']);

    // Eventos
    Route::get('/eventos', [EventoController::class, 'index']);
    Route::post('/eventos', [EventoController::class, 'store']);
    Route::get('/eventos/{evento}', [EventoController::class, 'show']);
    Route::delete('/eventos/{evento}', [EventoController::class, 'destroy']);

    // Inscrições em eventos
    Route::get('/inscricoes', [InscricaoEventoController::class, 'index']);
    Route::post('/eventos/{evento}/inscrever', [InscricaoEventoController::class, 'store']);
    Route::patch('/inscricoes/{inscricao}/cancelar', [InscricaoEventoController::class, 'cancelar']);
    Route::patch('/inscricoes/{inscricao}/status', [InscricaoEventoController::class, 'atualizarStatus']);

    // Solicitações de eventos / reservas de espaço
    Route::get('/solicitacoes-eventos', [SolicitacaoEventoController::class, 'index']);
    Route::post('/solicitacoes-eventos', [SolicitacaoEventoController::class, 'store']);
    Route::patch('/solicitacoes-eventos/{solicitacao}/aprovar', [SolicitacaoEventoController::class, 'aprovar']);
    Route::patch('/solicitacoes-eventos/{solicitacao}/recusar', [SolicitacaoEventoController::class, 'recusar']);

    // Solicitações de autorização de publicação
    Route::get('/solicitacoes-publicacao', [SolicitacaoPublicacaoController::class, 'index']);
    Route::post('/solicitacoes-publicacao', [SolicitacaoPublicacaoController::class, 'store']);
    Route::patch('/solicitacoes-publicacao/{solicitacao}/aprovar', [SolicitacaoPublicacaoController::class, 'aprovar']);
    Route::patch('/solicitacoes-publicacao/{solicitacao}/recusar', [SolicitacaoPublicacaoController::class, 'recusar']);

    // Grade horária semanal
    Route::get('/grade', [GradeHorarioController::class, 'index']);
    Route::post('/grade', [GradeHorarioController::class, 'store']);

    // Reclamações / Suporte
    Route::get('/reclamacoes', [ReclamacaoController::class, 'index']);
    Route::post('/reclamacoes', [ReclamacaoController::class, 'store']);
    Route::patch('/reclamacoes/{reclamacao}/responder', [ReclamacaoController::class, 'responder']);

    // Notificações
    Route::get('/notificacoes', [NotificacaoController::class, 'index']);
    Route::patch('/notificacoes/todas-lidas', [NotificacaoController::class, 'marcarTodasLidas']);
    Route::patch('/notificacoes/{notificacao}/lida', [NotificacaoController::class, 'marcarLida']);

    // Salas físicas
    Route::get('/salas', [SalaController::class, 'index']);
    Route::post('/salas', [SalaController::class, 'store']);
    Route::delete('/salas/{sala}', [SalaController::class, 'destroy']);

    // Calendário pessoal e da turma/turno
    Route::get('/calendario', [CalendarioController::class, 'index']);
    Route::post('/calendario', [CalendarioController::class, 'store']);
    Route::patch('/calendario/{calendarioEvento}', [CalendarioController::class, 'update']);
    Route::delete('/calendario/{calendarioEvento}', [CalendarioController::class, 'destroy']);
});

// API do aplicativo mobile (Expo / React Native)
Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::post('/auth/login', [MobileAuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/auth/me', [MobileAuthController::class, 'me']);
    Route::post('/auth/logout', [MobileAuthController::class, 'logout']);

    Route::get('/events', [MobileEventController::class, 'index']);
    Route::get('/events/{id}', [MobileEventController::class, 'show']);
    Route::post('/events/{id}/subscribe', [MobileEventController::class, 'subscribe']);
    Route::delete('/events/{id}/subscribe', [MobileEventController::class, 'unsubscribe']);

    Route::get('/schedule/week', [ScheduleController::class, 'week']);

    Route::get('/rooms', [ReservationController::class, 'rooms']);
    Route::get('/reservations', [ReservationController::class, 'index']);
    Route::post('/reservations', [ReservationController::class, 'store']);

    Route::get('/notifications', [MobileNotificationController::class, 'index']);
    Route::patch('/notifications/{id}/read', [MobileNotificationController::class, 'markRead']);

    Route::get('/complaints/categories', [ComplaintController::class, 'categories']);
    Route::get('/complaints', [ComplaintController::class, 'index']);
    Route::post('/complaints', [ComplaintController::class, 'store']);
});
