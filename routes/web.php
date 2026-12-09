<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CoordenadorController;
use App\Http\Controllers\AlunoController;

// Página inicial
Route::get('/', function () {
    return view('welcome');
});

// Rotas exclusivas para visitantes não autenticados
Route::middleware(['guest'])->group(function () {

    // Login
    Route::get('/login', [AuthController::class, 'showLogin'])
        ->name('login');

    Route::post('/login', [AuthController::class, 'login'])
        ->name('login.attempt');

    // Cadastro de alunos
    Route::get('/cadastro', [AlunoController::class, 'create'])
        ->name('alunos.create');

    Route::post('/cadastro', [AlunoController::class, 'store'])
        ->name('alunos.store');

});

// Rotas exclusivas para usuários autenticados
Route::middleware(['auth'])->group(function () {

    // Logout
    Route::post('/logout', [AuthController::class, 'logout'])
        ->name('logout');

    // Cadastro de coordenadores
    Route::get('/coordenadores/novo', [CoordenadorController::class, 'create'])
        ->name('coordenadores.create');

    Route::post('/coordenadores', [CoordenadorController::class, 'store'])
        ->name('coordenadores.store');

});
