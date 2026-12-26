# Songs and playlists are linked by a junction table

In the first version, each row in `songs` had a `playlist_id`. A song couldn't be saved without a playlist, and deleting a playlist also meant deleting its songs. Adding the same song to another playlist meant adding the song again, as another row in `songs`.

**Decision.** A junction table, `playlist_x_songs`, holds the relationship between playlists and songs. Its primary key is the pair (`playlist_id`, `song_id`), and both columns are foreign keys with `ON DELETE CASCADE`. I like that Postgres automatically guards the table against expected errors, like the same song being added to a playlist twice.

**Alternatives considered.**
- Keep `playlist_id` in `songs`, as in the first version: rejected because of the problems above.
- Store the playlist ids in `songs` as an array: it can't have a foreign key, so it has no guard. The same playlist could be stored twice for a song, and so could a playlist that doesn't exist. When a playlist is deleted, its id has to be removed from the arrays separately.

**Consequences.** The junction table only stores the relationship, so showing a playlist's songs needs a `JOIN` to get their information. A song can't be in the same playlist twice, even on purpose. If I ever want that, the table will need its own `id` column as the primary key instead of the pair.
