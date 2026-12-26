export type PlaylistSummary = { id: number; name: string; song_count: number; has_song: boolean };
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

const BASE_URL = 'http://localhost:8080';

function throwIfFailed(res: Response, notFoundMessage?: string) {
  if (res.status === 404 && notFoundMessage) throw new ApiError(404, notFoundMessage);
  if (!res.ok) throw new ApiError(res.status, 'Unexpected server error. Please try again.');
}

export async function getPlaylists(songId?: number): Promise<PlaylistSummary[]> {
  const query = songId === undefined ? '' : `?song_id=${songId}`;
  const res = await fetch(`${BASE_URL}/playlists${query}`);
  throwIfFailed(res);
  return res.json();
}

export async function getPlaylist(id: number): Promise<PlaylistDetail> {
  const res = await fetch(`${BASE_URL}/playlists/${id}`);
  throwIfFailed(res, 'This playlist no longer exists.');
  return res.json();
}

export async function createPlaylist(name: string): Promise<PlaylistSummary> {
  const res = await fetch(`${BASE_URL}/playlists`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  throwIfFailed(res);
  return res.json();
}

export async function renamePlaylist(id: number, name: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/playlists/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  throwIfFailed(res, 'This playlist no longer exists.');
}

export async function deletePlaylist(id: number): Promise<void> {
  const res = await fetch(`${BASE_URL}/playlists/${id}`, { method: 'DELETE' });
  throwIfFailed(res, 'This playlist no longer exists.');
}

export async function getSongs(): Promise<Song[]> {
  const res = await fetch(`${BASE_URL}/songs`);
  throwIfFailed(res);
  return res.json();
}

export function songAudioUrl(id: number) {
  return `${BASE_URL}/songs/${id}/audio`;
}

export async function addSong(playlistId: number, songId: number): Promise<void> {
  const res = await fetch(`${BASE_URL}/playlists/${playlistId}/songs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ song_id: songId }),
  });
  throwIfFailed(res, 'This playlist or song no longer exists.');
}

export async function removeSongFromPlaylist(playlistId: number, songId: number): Promise<void> {
  const res = await fetch(`${BASE_URL}/songs/${songId}/playlist/${playlistId}`, { method: 'DELETE' });
  throwIfFailed(res, 'This song is not in this playlist.');
}
