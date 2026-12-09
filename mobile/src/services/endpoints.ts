import {
  AuthResponse,
  ComplaintCategory,
  ComplaintItem,
  CreateComplaintPayload,
  CreateReservationPayload,
  EventFilterKind,
  EventItem,
  NotificationItem,
  ReservationRequest,
  Room,
  ScheduleClassItem,
  UserProfile,
} from '../types';
import { api } from './api';

export const authService = {
  async login(email: string, password: string): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/auth/login', {
      email,
      password,
    });
    return data;
  },

  async logout(): Promise<void> {
    await api.post('/auth/logout');
  },

  async me(): Promise<UserProfile> {
    const { data } = await api.get<{ user: UserProfile }>('/auth/me');
    return data.user;
  },
};

export const eventsService = {
  async list(kind: EventFilterKind = 'all'): Promise<EventItem[]> {
    const { data } = await api.get<{ data: EventItem[] }>('/events', {
      params: kind === 'all' ? undefined : { kind },
    });
    return data.data;
  },

  async listSubscribed(): Promise<EventItem[]> {
    const { data } = await api.get<{ data: EventItem[] }>('/events', {
      params: { subscribed: 1 },
    });
    return data.data;
  },

  async getById(id: number): Promise<EventItem> {
    const { data } = await api.get<{ data: EventItem }>(`/events/${id}`);
    return data.data;
  },

  async subscribe(id: number): Promise<void> {
    await api.post(`/events/${id}/subscribe`);
  },

  async unsubscribe(id: number): Promise<void> {
    await api.delete(`/events/${id}/subscribe`);
  },
};

export const scheduleService = {
  async getWeekSchedule(): Promise<ScheduleClassItem[]> {
    const { data } = await api.get<{ data: ScheduleClassItem[] }>('/schedule/week');
    return data.data;
  },
};

export const reservationsService = {
  async listRooms(): Promise<Room[]> {
    const { data } = await api.get<{ data: Room[] }>('/rooms');
    return data.data;
  },

  async list(): Promise<ReservationRequest[]> {
    const { data } = await api.get<{ data: ReservationRequest[] }>('/reservations');
    return data.data;
  },

  async create(payload: CreateReservationPayload): Promise<ReservationRequest> {
    const { data } = await api.post<{ data: ReservationRequest }>(
      '/reservations',
      payload,
    );
    return data.data;
  },
};

export const notificationsService = {
  async list(): Promise<NotificationItem[]> {
    const { data } = await api.get<{ data: NotificationItem[] }>('/notifications');
    return data.data;
  },

  async markAsRead(id: number): Promise<void> {
    await api.patch(`/notifications/${id}/read`);
  },
};

export const complaintsService = {
  async listCategories(): Promise<ComplaintCategory[]> {
    const { data } = await api.get<{ data: ComplaintCategory[] }>(
      '/complaints/categories',
    );
    return data.data;
  },

  async list(): Promise<ComplaintItem[]> {
    const { data } = await api.get<{ data: ComplaintItem[] }>('/complaints');
    return data.data;
  },

  async create(payload: CreateComplaintPayload): Promise<ComplaintItem> {
    const { data } = await api.post<{ data: ComplaintItem }>(
      '/complaints',
      payload,
    );
    return data.data;
  },
};
