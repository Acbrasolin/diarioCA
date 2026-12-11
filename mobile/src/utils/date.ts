const MONTHS_SHORT = [
  'JAN',
  'FEV',
  'MAR',
  'ABR',
  'MAI',
  'JUN',
  'JUL',
  'AGO',
  'SET',
  'OUT',
  'NOV',
  'DEZ',
];

const WEEKDAYS_FULL = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

export function formatHeaderToday(date = new Date()): string {
  const weekday = WEEKDAYS_FULL[date.getDay()].toUpperCase();
  const day = date.getDate();
  const month = MONTHS_SHORT[date.getMonth()];
  return `${weekday}, ${day} DE ${month}`;
}

function onlyDatePart(isoDate: string): string {
  // A API pode devolver "YYYY-MM-DD" ou o ISO completo
  // "YYYY-MM-DDTHH:mm:ss.ssssssZ".
  return isoDate.slice(0, 10);
}

export function formatDayMonth(isoDate: string): { day: string; month: string } {
  const parts = onlyDatePart(isoDate).split('-');
  if (parts.length !== 3) {
    return { day: '--', month: '---' };
  }
  const monthIndex = Number(parts[1]) - 1;
  return {
    day: parts[2],
    month: MONTHS_SHORT[monthIndex] ?? '---',
  };
}

export function formatDateBR(isoDate: string): string {
  const parts = onlyDatePart(isoDate).split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatTimeShort(timeStr: string): string {
  return timeStr.slice(0, 5);
}

export function getInitials(name: string): string {
  const tokens = name.trim().split(/\s+/);
  if (tokens.length === 0 || !tokens[0]) return 'CA';
  if (tokens.length === 1) return tokens[0].slice(0, 2).toUpperCase();
  return `${tokens[0][0]}${tokens[tokens.length - 1][0]}`.toUpperCase();
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
