
def test_create_playlist(client):
    response = client.post("/playlists", json={"name": "playlist1"})
    assert response.status_code == 201
    assert response.json()["name"] == "playlist1"

    response = client.get("/playlists")
    assert response.status_code == 200
    assert len(response.json()) == 1
