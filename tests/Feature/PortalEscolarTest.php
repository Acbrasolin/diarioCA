<?php

namespace Tests\Feature;

use App\Models\CategoriaReclamacao;
use App\Models\Classe;
use App\Models\Curso;
use App\Models\DiaSemana;
use App\Models\Etec;
use App\Models\Evento;
use App\Models\Materia;
use App\Models\Notificacao;
use App\Models\Reclamacao;
use App\Models\Sala;
use App\Models\SolicitacaoEvento;
use App\Models\SolicitacaoPublicacao;
use App\Models\Status;
use App\Models\Usuario;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PortalEscolarTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_raiz_redireciona_para_login_html(): void
    {
        $this->get('/')
            ->assertRedirect('/login.html');
    }

    public function test_login_me_inicio_e_logout_funcionam(): void
    {
        $login = $this->postJson('/api/login', [
            'email' => 'aluno1@aluno.cps.sp.gov.br',
            'senha' => '123456',
        ])->assertOk()->assertJsonStructure(['token', 'usuario']);

        $token = $login->json('token');

        $this->withToken($token)->getJson('/api/me')->assertOk()->assertJsonPath('email', 'aluno1@aluno.cps.sp.gov.br');
        $this->withToken($token)->getJson('/api/inicio')->assertOk()->assertJsonStructure(['usuario', 'eventos', 'notificacoes_nao_lidas', 'salas', 'dados_aluno']);
        $this->withToken($token)->postJson('/api/logout')->assertOk();
    }

    public function test_projeto_atende_apenas_a_etec_camargo_aranha_com_catalogo_completo_de_cursos(): void
    {
        $this->assertSame(1, Etec::count());
        $this->assertDatabaseHas('etecs', ['descritivo' => 'Etec Professor Camargo Aranha']);

        $this->assertSame(14, Curso::count());
        $this->assertDatabaseHas('cursos', ['sigla' => 'DS', 'descritivo' => 'Desenvolvimento de Sistemas']);
        $this->assertDatabaseHas('cursos', ['sigla' => 'GT', 'descritivo' => 'Guia de Turismo']);
        $this->assertDatabaseHas('cursos', ['sigla' => 'SACQ']);

        $this->assertSame(
            0,
            Classe::whereHas('etec', fn ($query) => $query->where('descritivo', '!=', 'Etec Professor Camargo Aranha'))->count()
        );
    }

    public function test_cadastro_de_aluno_valida_dominio_e_rm_ate_sete_digitos(): void
    {
        $this->getJson('/api/cadastro/classes')->assertOk();
        $classe = Classe::first();

        // Domínio inválido e RM com mais de 7 dígitos devem falhar
        $this->postJson('/api/cadastro', [
            'email' => 'aluno@gmail.com',
            'rm' => '12345678',
            'id_classe' => $classe->id_classe,
            'senha' => 'segredo123',
            'senha_confirmation' => 'segredo123',
        ])->assertStatus(422)->assertJsonValidationErrors(['email', 'rm']);

        // O domínio de coordenador não pode ser usado no cadastro de aluno
        $this->postJson('/api/cadastro', [
            'email' => 'aluno@cps.sp.gov.br',
            'rm' => '5556667',
            'id_classe' => $classe->id_classe,
            'senha' => 'segredo123',
            'senha_confirmation' => 'segredo123',
        ])->assertStatus(422)->assertJsonValidationErrors('email');

        // RM deve conter apenas números
        $this->postJson('/api/cadastro', [
            'email' => 'outroaluno@aluno.cps.sp.gov.br',
            'rm' => '12a4567',
            'id_classe' => $classe->id_classe,
            'senha' => 'segredo123',
            'senha_confirmation' => 'segredo123',
        ])->assertStatus(422)->assertJsonValidationErrors('rm');

        // Cadastro válido (com maiúsculas, que devem ser normalizadas)
        $this->postJson('/api/cadastro', [
            'email' => 'NovoAluno@Aluno.CPS.sp.gov.br',
            'rm' => '5556667',
            'id_classe' => $classe->id_classe,
            'senha' => 'segredo123',
            'senha_confirmation' => 'segredo123',
        ])->assertCreated();

        $this->assertDatabaseHas('usuarios', ['email' => 'novoaluno@aluno.cps.sp.gov.br']);
        $this->assertDatabaseHas('usuario_aluno', ['rm' => '5556667', 'pode_publicar' => false]);
    }

    public function test_login_normaliza_email_e_aceita_aluno_e_coordenador(): void
    {
        $this->postJson('/api/login', [
            'email' => '  Aluno1@ALUNO.CPS.SP.GOV.BR  ',
            'senha' => '123456',
        ])->assertOk()->assertJsonPath('usuario.email', 'aluno1@aluno.cps.sp.gov.br');

        $this->postJson('/api/login', [
            'email' => 'coordenador@cps.sp.gov.br',
            'senha' => '123456',
        ])->assertOk()->assertJsonPath('usuario.email', 'coordenador@cps.sp.gov.br');

        $this->postJson('/api/login', [
            'email' => 'coordenador@aluno.cps.sp.gov.br',
            'senha' => '123456',
        ])->assertUnauthorized();
    }

    public function test_apenas_coordenador_geral_pode_cadastrar_coordenador_com_dominio_cps(): void
    {
        $aluno = Usuario::where('email', 'aluno1@aluno.cps.sp.gov.br')->first();
        $this->actingAs($aluno, 'sanctum')->getJson('/api/coordenadores')->assertForbidden();

        $coordGeral = Usuario::where('email', 'geral@cps.sp.gov.br')->first();
        $etec = Etec::first();

        // E-mail de aluno não pode ser usado por coordenador
        $this->actingAs($coordGeral, 'sanctum')
            ->postJson('/api/coordenadores', [
                'email' => 'errado@aluno.cps.sp.gov.br',
                'senha' => 'segredo123',
                'senha_confirmation' => 'segredo123',
                'id_etec' => $etec->id_etec,
                'id_curso' => null,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('email');

        $this->actingAs($coordGeral, 'sanctum')
            ->postJson('/api/coordenadores', [
                'email' => 'novocoord@cps.sp.gov.br',
                'senha' => 'segredo123',
                'senha_confirmation' => 'segredo123',
                'id_etec' => $etec->id_etec,
                'id_curso' => null,
            ])
            ->assertCreated();

        $this->assertDatabaseHas('usuarios', ['email' => 'novocoord@cps.sp.gov.br']);
    }

    public function test_coordenador_cria_evento_e_valida_conflito_de_sala(): void
    {
        $coord = Usuario::where('email', 'coordenador@cps.sp.gov.br')->first();
        $sala = Sala::where('id_etec', $coord->etecId())->first();

        $this->actingAs($coord, 'sanctum')
            ->postJson('/api/eventos', [
                'titulo' => 'Hackathon ETEC',
                'descricao' => 'Maratona de código',
                'data_evento' => '2026-05-20',
                'hora_inicio' => '08:00',
                'hora_fim' => '12:00',
                'id_sala' => $sala->id_sala,
                'letivo' => true,
            ])
            ->assertCreated();

        $this->assertDatabaseHas('eventos', ['titulo' => 'Hackathon ETEC']);

        $this->actingAs($coord, 'sanctum')
            ->postJson('/api/eventos', [
                'titulo' => 'Evento Conflitante',
                'data_evento' => '2026-05-20',
                'hora_inicio' => '09:00',
                'hora_fim' => '11:00',
                'id_sala' => $sala->id_sala,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('id_sala');
    }

    public function test_aluno_inscreve_e_cancela_em_evento(): void
    {
        $aluno = Usuario::where('email', 'aluno2@aluno.cps.sp.gov.br')->first();
        $evento = Evento::where('titulo', 'Apresentação de TCC')->first();

        $this->actingAs($aluno, 'sanctum')
            ->postJson("/api/eventos/{$evento->id_evento}/inscrever")
            ->assertCreated();

        $this->assertDatabaseHas('inscricao_eventos', [
            'id_evento' => $evento->id_evento,
            'id_aluno' => $aluno->aluno->id_aluno,
            'id_status' => Status::APROVADO,
        ]);

        $inscricao = $aluno->aluno->inscricoes()->where('id_evento', $evento->id_evento)->first();

        $this->actingAs($aluno, 'sanctum')
            ->patchJson("/api/inscricoes/{$inscricao->id_inscricao}/cancelar")
            ->assertOk();

        $this->assertDatabaseHas('inscricao_eventos', [
            'id_inscricao' => $inscricao->id_inscricao,
            'id_status' => Status::CANCELADO,
        ]);
    }

    public function test_fluxo_aprovacao_solicitacao_evento_cria_evento_e_notifica(): void
    {
        $aluno = Usuario::where('email', 'aluno1@aluno.cps.sp.gov.br')->first();
        $coord = Usuario::where('email', 'coordenador@cps.sp.gov.br')->first();
        $sala = Sala::where('id_etec', $aluno->etecId())->first();

        $this->actingAs($aluno, 'sanctum')
            ->postJson('/api/solicitacoes-eventos', [
                'titulo' => 'Oficina de Git',
                'descricao' => 'Aprendendo versionamento',
                'data_evento' => '2026-06-10',
                'hora_inicio' => '14:00',
                'hora_fim' => '16:00',
                'id_sala' => $sala->id_sala,
            ])
            ->assertCreated();

        $solicitacao = SolicitacaoEvento::where('titulo', 'Oficina de Git')->firstOrFail();

        $this->actingAs($coord, 'sanctum')
            ->patchJson("/api/solicitacoes-eventos/{$solicitacao->id_solicitacao_evento}/aprovar")
            ->assertOk();

        $this->assertDatabaseHas('solicitacoes_eventos', [
            'id_solicitacao_evento' => $solicitacao->id_solicitacao_evento,
            'id_status' => Status::APROVADO,
        ]);
        $this->assertDatabaseHas('eventos', ['titulo' => 'Oficina de Git']);
        $this->assertDatabaseHas('notificacoes', [
            'id_usuario' => $aluno->id_usuario,
            'titulo' => 'Evento aprovado',
        ]);
    }

    public function test_fluxo_solicitacao_publicacao_atualiza_pode_publicar(): void
    {
        $aluno = Usuario::where('email', 'aluno2@aluno.cps.sp.gov.br')->first();
        $coord = Usuario::where('email', 'coordenador@cps.sp.gov.br')->first();

        $this->actingAs($aluno, 'sanctum')->postJson('/api/solicitacoes-publicacao')->assertCreated();

        $solicitacao = SolicitacaoPublicacao::where('id_aluno', $aluno->aluno->id_aluno)->firstOrFail();

        $this->actingAs($coord, 'sanctum')
            ->getJson('/api/solicitacoes-publicacao')
            ->assertOk()
            ->assertJsonFragment(['id_solicitacao' => $solicitacao->id_solicitacao]);

        $this->actingAs($coord, 'sanctum')
            ->patchJson("/api/solicitacoes-publicacao/{$solicitacao->id_solicitacao}/aprovar")
            ->assertOk();

        $this->assertTrue($aluno->aluno->fresh()->pode_publicar);
    }

    public function test_coordenador_recusa_publicacao_e_aluno_volta_a_nao_publicar(): void
    {
        $aluno = Usuario::where('email', 'aluno2@aluno.cps.sp.gov.br')->first();
        $coord = Usuario::where('email', 'coordenador@cps.sp.gov.br')->first();

        $this->actingAs($aluno, 'sanctum')->postJson('/api/solicitacoes-publicacao')->assertCreated();
        $solicitacao = SolicitacaoPublicacao::where('id_aluno', $aluno->aluno->id_aluno)->firstOrFail();

        $this->actingAs($coord, 'sanctum')
            ->patchJson("/api/solicitacoes-publicacao/{$solicitacao->id_solicitacao}/recusar")
            ->assertOk();

        $this->assertFalse($aluno->aluno->fresh()->pode_publicar);
        $this->assertDatabaseHas('notificacoes', [
            'id_usuario' => $aluno->id_usuario,
            'titulo' => 'Permissão recusada',
        ]);
    }

    public function test_grade_reclamacoes_notificacoes_e_salas_funcionam(): void
    {
        $coord = Usuario::where('email', 'coordenador@cps.sp.gov.br')->first();
        $aluno = Usuario::where('email', 'aluno1@aluno.cps.sp.gov.br')->first();
        $classe = Classe::first();
        $dia = DiaSemana::first();
        $materia = Materia::first();

        // Grade horária
        $this->actingAs($coord, 'sanctum')->postJson('/api/grade', [
            'id_classe' => $classe->id_classe,
            'id_dia_semana' => $dia->id_dia_semana,
            'primeira_aula' => $materia->id_materia,
            'segunda_aula' => $materia->id_materia,
            'terceira_aula' => $materia->id_materia,
            'quarta_aula' => $materia->id_materia,
            'quinta_aula' => $materia->id_materia,
            'sexta_aula' => $materia->id_materia,
        ])->assertCreated();

        $this->actingAs($aluno, 'sanctum')->getJson('/api/grade')->assertOk();

        // Reclamação
        $cat = CategoriaReclamacao::first();
        $this->actingAs($aluno, 'sanctum')->postJson('/api/reclamacoes', [
            'id_categoria' => $cat->id_categoria,
            'descricao' => 'Ventilador da sala precisa de manutenção.',
        ])->assertCreated();

        $rec = Reclamacao::where('descricao', 'Ventilador da sala precisa de manutenção.')->firstOrFail();
        $this->actingAs($coord, 'sanctum')->patchJson("/api/reclamacoes/{$rec->id_reclamacao}/responder", [
            'resposta' => 'Manutenção agendada.',
            'id_status' => Status::CONCLUIDO,
        ])->assertOk();

        // Notificação
        $notif = Notificacao::where('id_usuario', $aluno->id_usuario)->firstOrFail();
        $this->actingAs($aluno, 'sanctum')->patchJson("/api/notificacoes/{$notif->id_notificacao}/lida")->assertOk();
        $this->assertTrue($notif->fresh()->visualizada);

        // Salas
        $this->actingAs($coord, 'sanctum')->getJson('/api/salas')->assertOk();
    }

    public function test_aluno_envia_documento_anexado_ao_suporte(): void
    {
        Storage::fake('public');

        $aluno = Usuario::where('email', 'aluno1@aluno.cps.sp.gov.br')->first();
        $cat = CategoriaReclamacao::first();

        $this->actingAs($aluno, 'sanctum')
            ->post('/api/reclamacoes', [
                'id_categoria' => $cat->id_categoria,
                'descricao' => 'Envio do atestado médico para justificar a ausência.',
                'arquivo' => UploadedFile::fake()->create('atestado.pdf', 120, 'application/pdf'),
            ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('reclamacao.arquivo_url', fn ($url) => is_string($url) && str_starts_with($url, '/storage/documentos/'));

        $reclamacao = Reclamacao::where('descricao', 'like', 'Envio do atestado%')->firstOrFail();

        $this->assertNotNull($reclamacao->arquivo);
        Storage::disk('public')->assertExists($reclamacao->arquivo);
    }

    public function test_tela_reservas_e_endpoints_retornam_horarios_solicitante_e_aprovador(): void
    {
        $this->assertFileExists(public_path('reservas.html'));
        $this->assertFileExists(public_path('reservas.js'));

        $aluno = Usuario::where('email', 'aluno1@aluno.cps.sp.gov.br')->first();
        $coord = Usuario::where('email', 'coordenador@cps.sp.gov.br')->first();
        $sala = Sala::where('id_etec', $aluno->etecId())->first();

        $this->actingAs($aluno, 'sanctum')
            ->postJson('/api/solicitacoes-eventos', [
                'titulo' => 'Ensaio da Feira',
                'descricao' => 'Preparação dos estandes',
                'data_evento' => '2026-07-15',
                'hora_inicio' => '13:30',
                'hora_fim' => '15:00',
                'id_sala' => $sala->id_sala,
            ])
            ->assertCreated();

        $solicitacao = SolicitacaoEvento::where('titulo', 'Ensaio da Feira')->firstOrFail();

        $aprovacao = $this->actingAs($coord, 'sanctum')
            ->patchJson("/api/solicitacoes-eventos/{$solicitacao->id_solicitacao_evento}/aprovar")
            ->assertOk();

        $aprovacao->assertJsonPath('solicitacao.coordenador.usuario.email', 'coordenador@cps.sp.gov.br');

        $eventosResp = $this->actingAs($aluno, 'sanctum')
            ->getJson('/api/eventos?com_sala=1')
            ->assertOk();

        $eventoCriado = collect($eventosResp->json('eventos'))->firstWhere('titulo', 'Ensaio da Feira');
        $this->assertNotNull($eventoCriado);
        $this->assertSame('13:30', $eventoCriado['hora_inicio']);
        $this->assertSame('15:00', $eventoCriado['hora_fim']);
        $this->assertSame('aluno1@aluno.cps.sp.gov.br', $eventoCriado['criador']['email']);
        $this->assertSame('coordenador@cps.sp.gov.br', $eventoCriado['coordenador']['usuario']['email']);
        $this->assertSame($sala->descritivo, $eventoCriado['sala']['descritivo']);

        $solResp = $this->actingAs($coord, 'sanctum')
            ->getJson('/api/solicitacoes-eventos')
            ->assertOk();

        $solItem = collect($solResp->json())->firstWhere('titulo', 'Ensaio da Feira');
        $this->assertNotNull($solItem);
        $this->assertSame('aluno1@aluno.cps.sp.gov.br', $solItem['aluno']['usuario']['email']);
        $this->assertSame('coordenador@cps.sp.gov.br', $solItem['coordenador']['usuario']['email']);
    }

    public function test_calendario_pessoal_e_turma_com_permissoes(): void
    {
        $this->seed();

        $aluno = Usuario::where('id_cargo', 2)->firstOrFail();
        $coord = Usuario::where('id_cargo', 1)->firstOrFail();

        // Aluno comum cria evento pessoal
        $this->actingAs($aluno, 'sanctum')->postJson('/api/calendario', [
            'titulo' => 'Estudar Laravel',
            'data_evento' => now()->addDay()->toDateString(),
            'hora_inicio' => '14:00',
            'tipo' => 'pessoal',
        ])->assertCreated();

        // Aluno comum NÃO pode criar evento da turma/turno
        $this->actingAs($aluno, 'sanctum')->postJson('/api/calendario', [
            'titulo' => 'Prova de Banco de Dados',
            'data_evento' => now()->addDays(2)->toDateString(),
            'tipo' => 'turma',
        ])->assertForbidden();

        // Promove aluno a representante e valida que agora pode criar evento da turma
        $aluno->aluno->update(['representante' => true]);
        $this->actingAs($aluno->fresh(), 'sanctum')->postJson('/api/calendario', [
            'titulo' => 'Prova de Banco de Dados',
            'data_evento' => now()->addDays(2)->toDateString(),
            'tipo' => 'turma',
        ])->assertCreated();

        // Docente/Coordenador também pode criar evento da turma
        $this->actingAs($coord, 'sanctum')->postJson('/api/calendario', [
            'titulo' => 'Entrega de TCC',
            'data_evento' => now()->addDays(3)->toDateString(),
            'id_classe' => $aluno->aluno->id_classe,
            'tipo' => 'turma',
        ])->assertCreated();

        // Integração com /api/inicio
        $this->actingAs($aluno->fresh(), 'sanctum')
            ->getJson('/api/inicio')
            ->assertOk()
            ->assertJsonStructure([
                'calendario_resumo' => ['pessoal', 'turma'],
            ]);
    }
}
