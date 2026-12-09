import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Informe seu e-mail.')
    .email('Informe um e-mail válido.'),
  password: z
    .string()
    .min(6, 'A senha deve ter pelo menos 6 caracteres.'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const reservationSchema = z
  .object({
    titulo: z
      .string()
      .trim()
      .min(3, 'O título deve ter pelo menos 3 caracteres.')
      .max(100, 'O título deve ter no máximo 100 caracteres.'),
    id_sala: z
      .number({ message: 'Selecione um espaço.' })
      .int()
      .positive('Selecione um espaço válido.'),
    data_evento: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato AAAA-MM-DD (ex.: 2026-11-25).'),
    hora_inicio: z
      .string()
      .regex(/^\d{2}:\d{2}$/, 'Use o formato HH:MM (ex.: 14:00).'),
    hora_fim: z
      .string()
      .regex(/^\d{2}:\d{2}$/, 'Use o formato HH:MM (ex.: 15:30).'),
    descricao: z
      .string()
      .trim()
      .min(10, 'Descreva o objetivo com pelo menos 10 caracteres.')
      .max(1000, 'A descrição é muito longa.'),
  })
  .refine((data) => data.hora_fim > data.hora_inicio, {
    message: 'O horário de término deve ser maior que o de início.',
    path: ['hora_fim'],
  });

export type ReservationFormValues = z.infer<typeof reservationSchema>;

export const complaintSchema = z.object({
  id_categoria: z
    .number({ message: 'Selecione uma categoria.' })
    .int()
    .positive('Selecione uma categoria válida.'),
  descricao: z
    .string()
    .trim()
    .min(10, 'Descreva sua solicitação com pelo menos 10 caracteres.')
    .max(1000, 'A descrição é muito longa.'),
});

export type ComplaintFormValues = z.infer<typeof complaintSchema>;
