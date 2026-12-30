import main

def test_play_song(client, songs, tmp_path, monkeypatch):
    file = tmp_path / "Ben_Platt_Grow_As_We_Go.txt"
    file.write_bytes(b"testfile")
    monkeypatch.setattr(main, "FILES_DIR", tmp_path)

    response = client.get(f"/songs/{songs}/audio")
    assert response.content == b"testfile"

def test_song_file_missing(client, songs, tmp_path, monkeypatch):
    file = tmp_path / "missingfile.txt"
    file.write_bytes(b"testfile")
    monkeypatch.setattr(main, "FILES_DIR", tmp_path)

    response = client.get(f"/songs/{songs}/audio")
    assert response.status_code == 404
    assert response.json()["detail"] == "Audio not found."
