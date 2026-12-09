export const queryKeys = {
  dashboard: (userId: number | undefined) => ['dashboard', userId] as const,
  calendar: (userId: number | undefined) => ['calendar', userId] as const,
  events: (kind?: string) => ['events', kind ?? 'all'] as const,
  event: (id: number) => ['event', id] as const,
  subscribedEvents: ['events', 'subscribed'] as const,
  reservations: ['reservations'] as const,
  rooms: ['rooms'] as const,
  notifications: ['notifications'] as const,
  support: ['support'] as const,
};
