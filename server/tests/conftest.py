import pytest
from fastapi.testclient import TestClient
from main import app
from database import connect

@pytest.fixture
def client():
    with connect() as conn:
        row = conn.execute("SELECT current_database()").fetchone()
        assert row is not None
        db_name = row[0]
        if db_name != "testdb":
            pytest.exit("Not the test database")
        with TestClient(app) as c:
            conn.execute("TRUNCATE playlists, songs, playlist_x_songs RESTART IDENTITY")
            yield c

@pytest.fixture
def songs(client):
    with connect() as conn:
        row = conn.execute("""
            INSERT INTO songs (title, artist, filename)
            VALUES
               ('Grow As We Go', 'Ben Platt', 'Ben_Platt_Grow_As_We_Go.txt')
            RETURNING id
            """).fetchall()[0][0]
        return row
