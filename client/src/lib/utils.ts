import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow } from 'date-fns';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

const CURRENCY = (import.meta.env.VITE_CURRENCY as string) || 'NGN';

export function formatMoney(value: number | undefined | null): string {
  const n = typeof value === 'number' ? value : 0;
  return `${CURRENCY} ${n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(value: string | Date, pattern = 'dd MMM yyyy'): string {
  try {
    return format(new Date(value), pattern);
  } catch {
    return '—';
  }
}

export function formatDateTime(value: string | Date): string {
  return formatDate(value, 'dd MMM yyyy, HH:mm');
}

export function timeAgo(value: string | Date): string {
  try {
    return formatDistanceToNow(new Date(value), { addSuffix: true });
  } catch {
    return '—';
  }
}

export function initials(name: string): string {
  return name
    .split(' ')
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}
