import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { addSong, ApiError, createPlaylist, getPlaylists, PlaylistSummary, Song } from '../api/client';
import { messageFor, songCount } from '../format';
import { colors } from '../theme';
import { ErrorBanner } from './ErrorBanner';
import { FormDialog } from './FormDialog';
import { PlaylistArtwork } from './PlaylistArtwork';

export function AddToPlaylistSheet({ song, onDismiss }: { song: Song; onDismiss: () => void }) {
  const insets = useSafeAreaInsets();
  const [playlists, setPlaylists] = useState<PlaylistSummary[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [addingIds, setAddingIds] = useState<number[]>([]);
  const [addError, setAddError] = useState('');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const load = useCallback(async () => {
    try {
      setPlaylists(await getPlaylists(song.id));
      setLoadFailed(false);
    } catch (error) {
      console.log('Error:', error);
      setLoadFailed(true);
    }
  }, [song.id]);

  useEffect(() => {
    load();
  }, [load]);

  function markAdded(playlistId: number) {
    setPlaylists(
      (current) =>
        current?.map((p) => (p.id === playlistId ? { ...p, has_song: true, song_count: p.song_count + 1 } : p)) ?? null,
    );
  }

  async function handleAdd(playlist: PlaylistSummary) {
    setAddError('');
    setAddingIds((ids) => [...ids, playlist.id]);
    try {
      await addSong(playlist.id, song.id);
      markAdded(playlist.id);
    } catch (error) {
      console.log('Error:', error);
      const alreadyAdded = error instanceof ApiError && error.status === 409;
      if (!alreadyAdded) setAddError(messageFor(error));
      if (error instanceof ApiError) await load();
    } finally {
      setAddingIds((ids) => ids.filter((id) => id !== playlist.id));
    }
  }

  async function handleCreate(name: string) {
    setCreating(true);
    setCreateError('');
    setAddError('');
    try {
      const playlist = await createPlaylist(name);
      try {
        await addSong(playlist.id, song.id);
      } catch (error) {
        console.log('Error:', error);
        setPlaylists((current) => [...(current ?? []), playlist]);
        setAddError(`${playlist.name} was created, but the song wasn't added. Tap + to try again.`);
        setShowCreateDialog(false);
        return;
      }
      onDismiss();
      router.push(`/playlist/${playlist.id}`);
    } catch (error) {
      console.log('Error:', error);
      setCreateError(messageFor(error));
    } finally {
      setCreating(false);
    }
  }

  if (showCreateDialog) {
    return (
      <FormDialog
        title="New playlist"
        fields={[{ label: 'Name', maxLength: 30 }]}
        confirmLabel="Create"
        onDismiss={() => {
          setShowCreateDialog(false);
          setCreateError('');
        }}
        onConfirm={([name]) => handleCreate(name)}
        disabled={creating}
        errorMessage={createError}
      />
    );
  }

  return (
    <Modal transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={onDismiss}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onDismiss} accessibilityLabel="Close" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]} accessibilityViewIsModal>
          <View style={styles.header}>
            <Text style={styles.title} accessibilityRole="header">
              Add to playlist
            </Text>
            <Text style={styles.subtitle} numberOfLines={1}>
              {song.title} • {song.artist}
            </Text>
          </View>

          {addError ? <ErrorBanner message={addError} /> : null}

          {playlists ? (
            <>
              <Pressable
                accessibilityRole="button"
                onPress={() => setShowCreateDialog(true)}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <View style={styles.newIcon}>
                  <Ionicons name="add" size={24} color={colors.textPrimary} />
                </View>
                <Text style={styles.name}>New playlist</Text>
              </Pressable>
              <FlatList
                style={styles.list}
                data={playlists}
                keyExtractor={(p) => String(p.id)}
                renderItem={({ item }) => (
                  <View style={styles.row}>
                    <PlaylistArtwork playlistId={item.id} size={48} />
                    <View style={styles.rowText}>
                      <Text style={styles.name} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.subtitle}>{songCount(item.song_count)}</Text>
                    </View>
                    {item.has_song ? (
                      <Ionicons
                        name="checkmark-circle"
                        size={28}
                        color={colors.accent}
                        accessibilityLabel={`Already in ${item.name}`}
                      />
                    ) : (
                      <AddButton
                        playlistName={item.name}
                        adding={addingIds.includes(item.id)}
                        onPress={() => handleAdd(item)}
                      />
                    )}
                  </View>
                )}
                ListEmptyComponent={<Text style={styles.empty}>No playlists yet. Create one to add this song.</Text>}
              />
            </>
          ) : loadFailed ? (
            <ErrorBanner
              message="Couldn't load your playlists"
              onRetry={() => {
                setLoadFailed(false);
                load();
              }}
            />
          ) : (
            <ActivityIndicator style={styles.spinner} size="large" color={colors.accent} />
          )}

          <Pressable
            accessibilityRole="button"
            onPress={onDismiss}
            style={({ pressed }) => [styles.done, pressed && styles.pressed]}
          >
            <Text style={styles.doneText}>Done</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function AddButton({ playlistName, adding, onPress }: { playlistName: string; adding: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Add to ${playlistName}`}
      accessibilityState={{ disabled: adding, busy: adding }}
      onPress={onPress}
      disabled={adding}
      hitSlop={12}
      style={adding && styles.adding}
    >
      <Ionicons name="add-circle-outline" size={28} color={colors.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '75%',
    backgroundColor: colors.surfaceRaised,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 20,
  },
  header: { gap: 4, paddingHorizontal: 20, paddingBottom: 12 },
  title: { color: colors.textPrimary, fontSize: 18, fontWeight: 'bold' },
  subtitle: { color: colors.textSecondary, fontSize: 14 },
  list: { flexGrow: 0, flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 8 },
  rowText: { flex: 1, gap: 2 },
  name: { color: colors.textPrimary, fontSize: 16 },
  newIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  adding: { opacity: 0.3 },
  empty: { color: colors.textSecondary, fontSize: 14, paddingHorizontal: 20, paddingVertical: 16 },
  spinner: { paddingVertical: 40 },
  done: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  doneText: { color: colors.textPrimary, fontSize: 16, fontWeight: '600' },
  pressed: { opacity: 0.6 },
});
