import { ApiError } from './api/client';

export function messageFor(error: unknown) {
  return error instanceof ApiError ? error.message : "Couldn't reach the server. Check your connection and try again.";
}

export function formatTime(seconds: number) {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export function songCount(count: number) {
  return `${count} ${count === 1 ? 'song' : 'songs'}`;
}
