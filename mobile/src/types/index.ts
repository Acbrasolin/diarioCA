export type UserRole = 'aluno' | 'coordenador' | 'admin';

export interface StudentClass {
  id: number;
  nome: string;
  curso?: string | null;
  periodo?: string | null;
  ano?: number | null;
}

export interface UserProfile {
  id: number;
  email: string;
  nome: string;
  cargo: UserRole;
  rm?: string | null;
  pode_publicar?: boolean;
  classe?: StudentClass | null;
  etec?: string | null;
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
}

export type EventFilterKind = 'all' | 'notice' | 'public' | 'class';
export type EventKind = 'notice' | 'public' | 'class';

export interface EventItem {
  id: number;
  titulo: string;
  descricao: string;
  data_evento: string; // YYYY-MM-DD
  hora_inicio: string; // HH:mm
  hora_fim: string; // HH:mm
  kind: EventKind;
  letivo: boolean;
  sala?: string | null;
  classe?: string | null;
  autor?: string | null;
  inscrito: boolean;
}

export interface ScheduleClassItem {
  id: number;
  dia_semana_id: number;
  dia_semana: string;
  materia: string;
  hora_inicio: string;
  hora_fim: string;
  sala?: string | null;
}

export interface Room {
  id: number;
  descritivo: string;
}

export type ReservationStatus = 'Pendente' | 'Aprovado' | 'Rejeitado';

export interface ReservationRequest {
  id: number;
  titulo: string;
  descricao: string;
  data_evento: string;
  hora_inicio: string;
  hora_fim: string;
  sala: string | null;
  id_sala: number | null;
  status: ReservationStatus;
  data_solicitacao: string;
}

export interface CreateReservationPayload {
  titulo: string;
  descricao: string;
  data_evento: string;
  hora_inicio: string;
  hora_fim: string;
  id_sala: number;
}

export interface NotificationItem {
  id: number;
  titulo: string;
  mensagem: string;
  data_criacao: string;
  visualizada: boolean;
}

export interface ComplaintCategory {
  id: number;
  nome: string;
}

export interface ComplaintItem {
  id: number;
  categoria: string;
  descricao: string;
  resposta: string | null;
  status: string;
  data_criacao: string;
}

export interface CreateComplaintPayload {
  id_categoria: number;
  descricao: string;
}

export interface ApiError {
  message: string;
  status?: number;
  fieldErrors?: Record<string, string[]>;
}
