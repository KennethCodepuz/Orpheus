export type PlaylistSummary = { id: number; name: string; song_count: number };
export type Song = { id: number; title: string; artist: string };
export type PlaylistDetail = { id: number; name: string; songs: Song[] };

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

// The phone reaches the server on your PC through `adb reverse tcp:8080 tcp:8080`.
const BASE_URL = 'http://localhost:8080';

export async function getPlaylists(): Promise<PlaylistSummary[]> {
  const res = await fetch(`${BASE_URL}/playlists`);
  return res.json();
}

export async function getPlaylist(id: number): Promise<PlaylistDetail> {
  const res = await fetch(`${BASE_URL}/playlists/${id}`);
  return res.json();
}

export async function createPlaylist(name: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/playlists`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });

  if(!res.ok) throw new ApiError(res.status, `Request failed: ${res.status}`)
  return
}

export async function renamePlaylist(id: number, name: string): Promise<void> {
  await fetch(`${BASE_URL}/playlists/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
}

export async function deletePlaylist(id: number): Promise<void> {
  await fetch(`${BASE_URL}/playlists/${id}`, { method: 'DELETE' });
}

export async function addSong(playlistId: number, title: string, artist: string): Promise<void> {
  await fetch(`${BASE_URL}/playlists/${playlistId}/songs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, artist }),
  });
}

export async function deleteSong(id: number): Promise<void> {
  await fetch(`${BASE_URL}/songs/${id}`, { method: 'DELETE' });
}
