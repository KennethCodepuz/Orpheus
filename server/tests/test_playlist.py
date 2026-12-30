
def test_create_playlist(client):
    response = client.post("/playlists", json={"name": "playlist1"})
    assert response.status_code == 201
    assert response.json()["name"] == "playlist1"

    response = client.get("/playlists")
    assert response.status_code == 200
    assert len(response.json()) == 1

def test_rename_playlist(client):
    playlist_id = 2
    response = client.put(f"/playlists/{playlist_id}", json={"name": "playlist2"})
    assert response.status_code == 404

def test_add_song(client, songs):
    response = client.post("/playlists", json={"name": "playlist1"})
    assert response.status_code == 201

    playlist_id = 1
    response = client.post(f"/playlists/{playlist_id}/songs", json={"song_id": songs})
    response2 = client.post(f"/playlists/{playlist_id}/songs", json={"song_id": songs})
    assert response2.status_code == 409
