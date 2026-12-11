<?php

namespace Tests\Feature;

use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MobileApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_mobile_api_full_student_flow(): void
    {
        $this->seed(DatabaseSeeder::class);

        $loginResponse = $this->postJson('/api/auth/login', [
            'email' => 'aluno1@aluno.cps.sp.gov.br',
            'password' => '123456',
        ]);

        $loginResponse->assertOk()
            ->assertJsonStructure([
                'token',
                'user' => ['id', 'email', 'nome', 'cargo', 'rm', 'classe'],
            ]);

        $token = $loginResponse->json('token');
        $headers = ['Authorization' => "Bearer {$token}"];

        $this->getJson('/api/auth/me', $headers)
            ->assertOk()
            ->assertJsonPath('user.email', 'aluno1@aluno.cps.sp.gov.br');

        $events = $this->getJson('/api/events', $headers)
            ->assertOk()
            ->json('data');

        $this->assertNotEmpty($events);
        $publicEvent = collect($events)->firstWhere('kind', 'public');
        $this->assertNotNull($publicEvent);

        $this->postJson("/api/events/{$publicEvent['id']}/subscribe", [], $headers)
            ->assertCreated();

        $this->deleteJson("/api/events/{$publicEvent['id']}/subscribe", [], $headers)
            ->assertOk();

        $this->getJson('/api/schedule/week', $headers)
            ->assertOk()
            ->assertJsonCount(30, 'data');

        $rooms = $this->getJson('/api/rooms', $headers)
            ->assertOk()
            ->json('data');
        $this->assertNotEmpty($rooms);

        $this->postJson('/api/reservations', [
            'titulo' => 'Estudo em grupo',
            'descricao' => 'Revisão para a prova semestral de Banco de Dados.',
            'data_evento' => '2026-12-15',
            'hora_inicio' => '14:00',
            'hora_fim' => '15:30',
            'id_sala' => $rooms[0]['id'],
        ], $headers)->assertCreated()
            ->assertJsonPath('data.status', 'Pendente');

        $notifications = $this->getJson('/api/notifications', $headers)
            ->assertOk()
            ->json('data');
        $this->assertNotEmpty($notifications);

        $this->patchJson("/api/notifications/{$notifications[0]['id']}/read", [], $headers)
            ->assertOk();

        $categories = $this->getJson('/api/complaints/categories', $headers)
            ->assertOk()
            ->json('data');
        $this->assertNotEmpty($categories);

        $this->postJson('/api/complaints', [
            'id_categoria' => $categories[0]['id'],
            'descricao' => 'O projetor da sala precisa de ajuste no cabo HDMI.',
        ], $headers)->assertCreated()
            ->assertJsonPath('data.status', 'Pendente');

        $this->postJson('/api/auth/logout', [], $headers)
            ->assertOk();
    }
}
