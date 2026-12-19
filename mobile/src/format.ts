import { ApiError } from './api/client';

export function messageFor(error: unknown) {
  return error instanceof ApiError ? error.message : "Couldn't reach the server. Check your connection and try again.";
}

export function songCount(count: number) {
  return `${count} ${count === 1 ? 'song' : 'songs'}`;
}
