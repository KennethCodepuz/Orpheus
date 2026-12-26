import os

import psycopg
from psycopg.errors import ForeignKeyViolation, UniqueViolation
from pydantic import BaseModel, StringConstraints
from typing import Annotated, Dict


class PlaylistSummary(BaseModel):
    id: int
    name: str
    song_count: int
    has_song: bool = False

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
    song_id: int

class SongNotFound(Exception):
    pass

class PlaylistNotFound(Exception):
    pass

class SongAlreadyAdded(Exception):
    pass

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
                playlist_id INT,
                song_id INT,
                position SERIAL NOT NULL,
                added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

                CONSTRAINT fk_playlist
                    FOREIGN KEY (playlist_id) REFERENCES playlists(id) ON DELETE CASCADE,

                CONSTRAINT fk_song
                    FOREIGN KEY (song_id) REFERENCES songs(id) ON DELETE CASCADE,

                CONSTRAINT pk_playlist_x_song
                    PRIMARY KEY (playlist_id, song_id)
            )
            """
        )


def list_playlists(song_id: int | None) -> list[PlaylistSummary]:
    with connect() as conn:
        rows = conn.execute(
            """SELECT p.id, p.name,
                EXISTS (SELECT * FROM playlist_x_songs as pxs WHERE pxs.playlist_id = p.id AND pxs.song_id = %s) AS has_song,
                    (SELECT COUNT(*) FROM playlist_x_songs as pxs WHERE pxs.playlist_id = p.id) AS song_count
                        FROM playlists p ORDER BY p.id
            """
            , (song_id,)).fetchall()
    return [PlaylistSummary(id=r[0], name=r[1], has_song=r[2], song_count=r[3]) for r in rows]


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


def add_song(playlist_id: int, song: SongInput) -> None:
    with connect() as conn:
        try:
            conn.execute(
                "INSERT INTO playlist_x_songs (playlist_id, song_id) VALUES (%s, %s)", (playlist_id, song.song_id),
            )
        except psycopg.errors.ForeignKeyViolation as e:

            if e.diag.constraint_name == "fk_playlist":
                raise PlaylistNotFound()

            elif e.diag.constraint_name == "fk_song":
                raise SongNotFound()

            else:
                raise
        except UniqueViolation:
            raise SongAlreadyAdded()


def get_song_filename(song_id: int) -> str | None:
    with connect() as conn:
        song = conn.execute(
            "SELECT songs.filename FROM songs WHERE id = %s", (song_id,)
        ).fetchone()
        if song is None:
            return None
    return song[0]

def remove_song_from_playlist(playlist_id: int, song_id: int) -> int:
    with connect() as conn:
        deleted = conn.execute("DELETE FROM playlist_x_songs WHERE playlist_id = %s AND song_id = %s", (playlist_id, song_id))
        return deleted.rowcount
