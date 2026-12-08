<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CoordenadorController;
use App\Http\Controllers\AlunoController;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
Route::post('/login', [AuthController::class, 'login'])->name('login.attempt');
Route::get('/cadastro', [AlunoController::class, 'create'])->name('alunos.create');
Route::post('/cadastro', [AlunoController::class, 'store'])->name('alunos.store');


// Route::middleware('guest')->group(function () {
//     Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
//     Route::post('/login', [AuthController::class, 'login'])->name('login.attempt');

//     Route::get('/cadastro', [AlunoController::class, 'create'])->name('alunos.create');
//     Route::post('/cadastro', [AlunoController::class, 'store'])->name('alunos.store');
// });

Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth')->name('logout');

Route::middleware('auth')->group(function () {
    Route::get('/coordenadores/novo', [CoordenadorController::class, 'create'])->name('coordenadores.create');
    Route::post('/coordenadores', [CoordenadorController::class, 'store'])->name('coordenadores.store');
});