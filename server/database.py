import os

import psycopg
from psycopg.errors import ForeignKeyViolation
from pydantic import BaseModel, StringConstraints
from typing import Annotated


class PlaylistSummary(BaseModel):
    id: int
    name: str
    song_count: int

class Song(BaseModel):
    id: int
    title: str
    artist: str


class PlaylistDetail(BaseModel):
    id: int
    name: str
    songs: list[Song]


class PlaylistInput(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=30)]


class SongInput(BaseModel):
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)]
    artist: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=50)]


DB_URL = os.environ.get("DB_URL", "postgresql://localhost:5432/music_directory")
DB_USER = os.environ.get("DB_USER", "music_directory")
DB_PASSWORD = os.environ.get("DB_PASSWORD")
if DB_PASSWORD is None:
    raise RuntimeError("Set the DB_PASSWORD environment variable")


def connect():
    # v0: opens a new connection for every query, and every statement commits on its own.
    return psycopg.connect(DB_URL, user=DB_USER, password=DB_PASSWORD, autocommit=True)


def create_tables():
    with connect() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS playlists (
                id   SERIAL PRIMARY KEY,
                name TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS songs (
                id          SERIAL PRIMARY KEY,
                title       TEXT NOT NULL,
                artist      TEXT NOT NULL,
                filename    TEXT NOT NULL UNIQUE
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS playlist_x_songs(
                playlist_id INT REFERENCES playlists(id) ON DELETE CASCADE,
                song_id INT REFERENCES songs(id) ON DELETE CASCADE,
                position SERIAL NOT NULL,
                added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

                PRIMARY KEY (playlist_id, song_id)
            )
            """
        )


def list_playlists() -> list[PlaylistSummary]:
    with connect() as conn:
        rows = conn.execute(
            "SELECT p.id, p.name, (SELECT COUNT(*) FROM playlist_x_songs pxs WHERE pxs.playlist_id = p.id) "
            "FROM playlists p ORDER BY p.id"
        ).fetchall()
    return [PlaylistSummary(id=r[0], name=r[1], song_count=r[2]) for r in rows]


def list_songs() -> list[Song]:
    with connect() as conn:
        rows = conn.execute(
            "SELECT id, title, artist FROM songs ORDER BY id ASC"
        ).fetchall()
    return [Song(id=r[0], title=r[1], artist=r[2]) for r in rows]


def get_playlist(playlist_id: int) -> PlaylistDetail | None:
    with connect() as conn:
        row = conn.execute("SELECT name FROM playlists WHERE id = %s", (playlist_id,)).fetchone()
        if row is None:
            return None
        songs = conn.execute(
            "SELECT s.id, s.title, s.artist FROM playlist_x_songs AS pxs INNER JOIN songs AS s ON pxs.song_id = s.id WHERE pxs.playlist_id = %s ORDER BY pxs.position ASC", (playlist_id,)
        ).fetchall()
    return PlaylistDetail(
        id=playlist_id,
        name=row[0],
        songs=[Song(id=s[0], title=s[1], artist=s[2]) for s in songs],
    )


def create_playlist(name: str) -> PlaylistSummary:
    with connect() as conn:
        new_id = conn.execute("INSERT INTO playlists (name) VALUES (%s) RETURNING id", (name,)).fetchone()[0]
    return PlaylistSummary(id=new_id, name=name, song_count=0)


def rename_playlist(playlist_id: int, name: str) -> int:
    with connect() as conn:
        renamed = conn.execute("UPDATE playlists SET name = %s WHERE id = %s", (name, playlist_id))
        return renamed.rowcount


def delete_playlist(playlist_id: int) -> int:
    with connect() as conn:
        cur = conn.execute("DELETE FROM playlists WHERE id = %s", (playlist_id,))
        return cur.rowcount


def add_song(playlist_id: int, song: SongInput) -> Song | None:
    with connect() as conn:
        try:
            new_id = conn.execute(
                "INSERT INTO songs (playlist_id, title, artist) VALUES (%s, %s, %s) RETURNING id",
                (playlist_id, song.title, song.artist),
            ).fetchone()[0]
            return Song(id=new_id, title=song.title, artist=song.artist)
        except ForeignKeyViolation:
            return None


def delete_song(song_id: int) -> int:
    with connect() as conn:
        deleted = conn.execute("DELETE FROM songs WHERE id = %s", (song_id,))
        return deleted.rowcount
