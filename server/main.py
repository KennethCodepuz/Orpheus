from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI, HTTPException

import database as db


@asynccontextmanager
async def lifespan(app: FastAPI):
    db.create_tables()
    yield


app = FastAPI(lifespan=lifespan)


@app.get("/playlists")
def list_playlists() -> list[db.PlaylistSummary]:
    return db.list_playlists()


@app.post("/playlists", status_code=201)
def create_playlist(body: db.PlaylistInput) -> db.PlaylistSummary:
    return db.create_playlist(body.name)


@app.get("/playlists/{playlist_id}")
def get_playlist(playlist_id: int) -> db.PlaylistDetail:
    playlist = db.get_playlist(playlist_id)
    if playlist is None:
        raise HTTPException(status_code=404)
    return playlist


@app.put("/playlists/{playlist_id}", status_code=204)
def rename_playlist(playlist_id: int, body: db.PlaylistInput):
    renamed = db.rename_playlist(playlist_id, body.name)
    if renamed == 0:
        raise HTTPException(status_code=404, detail="Playlist not found.")


@app.delete("/playlists/{playlist_id}", status_code=204)
def delete_playlist(playlist_id: int):
    deleted = db.delete_playlist(playlist_id)
    if deleted == 0:
        raise HTTPException(status_code=404, detail="Playlist not found.")


@app.post("/playlists/{playlist_id}/songs", status_code=201)
def add_song(playlist_id: int, body: db.SongInput) -> db.Song:
    song = db.add_song(playlist_id, body)
    if song is None:
        raise HTTPException(status_code=404, detail="Playlist not found.")
    return song


@app.delete("/songs/{song_id}", status_code=204)
def delete_song(song_id: int):
    deleted = db.delete_song(song_id)
    if deleted == 0:
        raise HTTPException(status_code=404, detail="Song not found.")


if __name__ == "__main__":
    # Bound to localhost only: the phone reaches it through `adb reverse`, not over the network.
    uvicorn.run(app, host="127.0.0.1", port=8080)
