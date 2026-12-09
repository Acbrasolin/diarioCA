<?php

namespace Database\Seeders;

use App\Models\CategoriaReclamacao;
use App\Models\Classe;
use App\Models\Evento;
use App\Models\InscricaoEvento;
use App\Models\Notificacao;
use App\Models\Reclamacao;
use App\Models\Sala;
use App\Models\SolicitacaoEvento;
use App\Models\SolicitacaoPublicacao;
use App\Models\Status;
use App\Models\UsuarioAluno;
use App\Models\UsuarioCoordenador;
use Illuminate\Database\Seeder;

class MovimentacoesSeeder extends Seeder
{
    public function run(): void
    {
        $coord1 = UsuarioCoordenador::whereHas('usuario', fn ($q) => $q->where('email', 'coordenador@cps.sp.gov.br'))->first();
        $coord2 = UsuarioCoordenador::whereHas('usuario', fn ($q) => $q->where('email', 'coordenador2@cps.sp.gov.br'))->first();

        $aluno1 = UsuarioAluno::where('rm', '1234567')->first();
        $aluno2 = UsuarioAluno::where('rm', '7654321')->first();
        $aluno3 = UsuarioAluno::where('rm', '4567891')->first();

        $classes = Classe::orderBy('id_classe')->get();
        $classe1 = $classes[0];
        $classe2 = $classes[1] ?? $classe1;
        $classe3 = $classes[2] ?? $classe1;

        $labInfo = Sala::where('descritivo', 'Laboratório de Informática')->first();
        $salaReunioes = Sala::where('descritivo', 'Sala de Reuniões')->first();
        $auditorio = Sala::where('descritivo', 'Auditório')->first();

        // Eventos confirmados
        $evento1 = Evento::firstOrCreate(
            ['titulo' => 'Palestra de Tecnologia', 'data_evento' => '2026-02-10'],
            [
                'descricao' => 'Palestra sobre o mercado de tecnologia',
                'hora_inicio' => '08:00:00',
                'hora_fim' => '10:00:00',
                'id_classe' => $classe1->id_classe,
                'id_sala' => $labInfo?->id_sala,
                'id_usuario_criador' => $coord1->id_usuario,
                'id_coordenador' => $coord1->id_coordenador,
                'letivo' => true,
            ]
        );

        $evento2 = Evento::firstOrCreate(
            ['titulo' => 'Apresentação de TCC', 'data_evento' => '2026-02-15'],
            [
                'descricao' => 'Apresentação dos projetos de conclusão',
                'hora_inicio' => '09:00:00',
                'hora_fim' => '12:00:00',
                'id_classe' => $classe1->id_classe,
                'id_sala' => $salaReunioes?->id_sala,
                'id_usuario_criador' => $coord1->id_usuario,
                'id_coordenador' => $coord1->id_coordenador,
                'letivo' => true,
            ]
        );

        Evento::firstOrCreate(
            ['titulo' => 'Aula Especial de Gastronomia', 'data_evento' => '2026-02-20'],
            [
                'descricao' => 'Atividade prática especial',
                'hora_inicio' => '08:00:00',
                'hora_fim' => '11:00:00',
                'id_classe' => $classe2->id_classe,
                'id_sala' => $auditorio?->id_sala,
                'id_usuario_criador' => $coord2->id_usuario,
                'id_coordenador' => $coord2->id_coordenador,
                'letivo' => true,
            ]
        );

        Evento::firstOrCreate(
            ['titulo' => 'Evento Escolar', 'data_evento' => '2026-02-25'],
            [
                'descricao' => 'Evento geral da ETEC',
                'hora_inicio' => '13:00:00',
                'hora_fim' => '17:00:00',
                'id_classe' => $classe3->id_classe,
                'id_sala' => $auditorio?->id_sala,
                'id_usuario_criador' => $coord2->id_usuario,
                'id_coordenador' => $coord2->id_coordenador,
                'letivo' => false,
            ]
        );

        // Inscrições em eventos
        InscricaoEvento::firstOrCreate(
            ['id_evento' => $evento1->id_evento, 'id_aluno' => $aluno1->id_aluno],
            ['data_inscricao' => '2026-02-01 10:00:00', 'id_status' => Status::APROVADO]
        );

        InscricaoEvento::firstOrCreate(
            ['id_evento' => $evento1->id_evento, 'id_aluno' => $aluno2->id_aluno],
            ['data_inscricao' => '2026-02-01 11:00:00', 'id_status' => Status::APROVADO]
        );

        InscricaoEvento::firstOrCreate(
            ['id_evento' => $evento2->id_evento, 'id_aluno' => $aluno1->id_aluno],
            ['data_inscricao' => '2026-02-02 09:00:00', 'id_status' => Status::PENDENTE]
        );

        // Solicitações de autorização geral para publicar
        SolicitacaoPublicacao::firstOrCreate(
            ['id_aluno' => $aluno1->id_aluno, 'id_coordenador' => $coord1->id_coordenador],
            [
                'id_status' => Status::APROVADO,
                'data_solicitacao' => '2026-01-15 08:00:00',
                'data_resposta' => '2026-01-16 10:00:00',
            ]
        );

        SolicitacaoPublicacao::firstOrCreate(
            ['id_aluno' => $aluno3->id_aluno, 'id_coordenador' => $coord2->id_coordenador],
            [
                'id_status' => Status::PENDENTE,
                'data_solicitacao' => '2026-01-17 09:00:00',
                'data_resposta' => null,
            ]
        );

        // Solicitações de eventos
        SolicitacaoEvento::firstOrCreate(
            ['id_aluno' => $aluno1->id_aluno, 'titulo' => 'Campeonato de Programação'],
            [
                'descricao' => 'Competição entre alunos de DS',
                'data_evento' => '2026-03-10',
                'hora_inicio' => '08:00:00',
                'hora_fim' => '12:00:00',
                'id_classe' => $classe1->id_classe,
                'id_sala' => $labInfo?->id_sala,
                'id_coordenador' => $coord1->id_coordenador,
                'id_status' => Status::PENDENTE,
                'data_solicitacao' => '2026-02-01 10:00:00',
            ]
        );

        SolicitacaoEvento::firstOrCreate(
            ['id_aluno' => $aluno3->id_aluno, 'titulo' => 'Evento de Gastronomia'],
            [
                'descricao' => 'Exposição de pratos preparados pelos alunos',
                'data_evento' => '2026-03-15',
                'hora_inicio' => '13:00:00',
                'hora_fim' => '16:00:00',
                'id_classe' => $classe2->id_classe,
                'id_sala' => $auditorio?->id_sala,
                'id_coordenador' => $coord2->id_coordenador,
                'id_status' => Status::PENDENTE,
                'data_solicitacao' => '2026-02-02 14:00:00',
            ]
        );

        // Reclamações
        $catAulas = CategoriaReclamacao::where('descritivo', 'Aulas')->first();
        $catInfra = CategoriaReclamacao::where('descritivo', 'Infraestrutura')->first();

        Reclamacao::firstOrCreate(
            ['id_usuario' => $aluno1->id_usuario, 'descricao' => 'Problemas com o horário das aulas'],
            [
                'id_categoria' => $catAulas->id_categoria,
                'id_coordenador' => $coord1->id_coordenador,
                'resposta' => 'Estamos verificando a situação.',
                'data_criacao' => '2026-02-05 09:00:00',
                'id_status' => Status::APROVADO,
            ]
        );

        Reclamacao::firstOrCreate(
            ['id_usuario' => $aluno2->id_usuario, 'descricao' => 'Projetor da sala não está funcionando'],
            [
                'id_categoria' => $catInfra->id_categoria,
                'id_coordenador' => $coord2->id_coordenador,
                'resposta' => null,
                'data_criacao' => '2026-02-06 10:00:00',
                'id_status' => Status::PENDENTE,
            ]
        );

        // Notificações
        Notificacao::firstOrCreate(
            ['id_usuario' => $aluno1->id_usuario, 'titulo' => 'Inscrição confirmada'],
            [
                'mensagem' => 'Sua inscrição na palestra foi confirmada.',
                'data_criacao' => '2026-02-01 10:00:00',
                'visualizada' => false,
            ]
        );

        Notificacao::firstOrCreate(
            ['id_usuario' => $aluno2->id_usuario, 'titulo' => 'Nova resposta'],
            [
                'mensagem' => 'Sua reclamação recebeu uma resposta.',
                'data_criacao' => '2026-02-05 11:00:00',
                'visualizada' => true,
            ]
        );
    }
}
