from contextlib import asynccontextmanager

from fastapi.responses import FileResponse
import uvicorn
from fastapi import FastAPI, HTTPException
from pathlib import Path

import database as db

BASE_DIR = Path(__file__).resolve().parent.parent.parent
FILES_DIR = BASE_DIR / "Music"


@asynccontextmanager
async def lifespan(app: FastAPI):
    db.create_tables()
    yield


app = FastAPI(lifespan=lifespan)


@app.get("/playlists")
def list_playlists(song_id: int | None = None) -> list[db.PlaylistSummary]:
    return db.list_playlists(song_id)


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


@app.post("/playlists/{playlist_id}/songs", status_code=204)
def add_song(playlist_id: int, body: db.SongInput):
    try:
        db.add_song(playlist_id, body)
    except db.PlaylistNotFound:
        raise HTTPException(status_code=404, detail="Playlist not found.")
    except db.SongNotFound:
        raise HTTPException(status_code=404, detail="Song not found.")
    except db.SongAlreadyAdded:
        raise HTTPException(status_code=409, detail="Song already added to playlist.")


@app.delete("/songs/{song_id}/playlist/{playlist_id}", status_code=204)
def remove_song_from_playlist(playlist_id: int, song_id: int):
    deleted = db.remove_song_from_playlist(playlist_id, song_id)
    if deleted == 0:
        raise HTTPException(status_code=404, detail="Song not found.")


@app.get("/test/song/{song_id}")
def get_song(song_id: int):
    SONGS = {
        0: "Ben_Platt_Grow_As_We_Go",
        1: "Dan_Stevens_Evermore",
        2: "Hozier_Do_I_Wanna_Know",
        3: "Mandy_Moore_Zachary_Levi_I_See_the_Light",
        4: "Mena_Massoud_Naomi_Scott_A_Whole_New_World"
    }

    if song_id not in SONGS:
        raise HTTPException(status_code=404, detail="Song not found.")
    return FileResponse(FILES_DIR / f"{SONGS[song_id]}.mp3")

@app.get("/songs")
def get_all_songs():
    return db.list_songs()



if __name__ == "__main__":
    # Bound to localhost only: the phone reaches it through `adb reverse`, not over the network.
    uvicorn.run(app, host="127.0.0.1", port=8080)
