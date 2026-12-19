import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useState, useCallback } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createPlaylist, deletePlaylist, getPlaylists, PlaylistSummary, renamePlaylist, ApiError } from '../../api/client';
import { AlertContent, AlertDialog } from '../../components/AlertDialog';
import { FormDialog } from '../../components/FormDialog';
import { PlaylistArtwork } from '../../components/PlaylistArtwork';
import { ErrorBanner } from '../../components/ErrorBanner';
import { messageFor, songCount } from '../../format';
import { colors } from '../../theme';


export default function LibraryScreen() {
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([]);
  const [playlistsError, setPlaylistsError] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [renaming, setRenaming] = useState<PlaylistSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [disabledButtons, setDisabledButtons] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [alert, setAlert] = useState<AlertContent | null>(null);
  // A list, because a second playlist can be deleted while the first is still in progress.
  const [deletingIds, setDeletingIds] = useState<number[]>([]);

  async function reload() {
    try {
      setLoading(true);
      setPlaylists(await getPlaylists());
      setPlaylistsError(false);
    } catch (error) {
      console.log("Error:", error);
      setPlaylistsError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

   useFocusEffect(
      useCallback(() => {
         reload();
      }, [])
   );

  function openMenu(playlist: PlaylistSummary) {
    setAlert({
      title: playlist.name,
      message: `Playlist • ${songCount(playlist.song_count)}`,
      artworkId: playlist.id,
      buttons: [
        { text: 'Rename', icon: 'pencil-outline', onPress: () => setRenaming(playlist) },
        {
          text: 'Delete',
          icon: 'trash-outline',
          style: 'destructive',
          onPress: () => confirmDelete(playlist),
        },
        { text: 'Cancel', style: 'cancel' },
      ],
    });
  }

  function confirmDelete(playlist: PlaylistSummary) {
    setAlert({
      title: `Delete ${playlist.name}?`,
      message:
        playlist.song_count === 0
          ? "This can't be undone."
          : `This also deletes its ${songCount(playlist.song_count)} and can't be undone.`,
      artworkId: playlist.id,
      buttons: [
        { text: 'Delete playlist', icon: 'trash-outline', style: 'destructive', onPress: () => handleDelete(playlist) },
        { text: 'Cancel', style: 'cancel' },
      ],
    });
  }

  async function handleDelete(playlist: PlaylistSummary) {
    setDeletingIds((ids) => [...ids, playlist.id]);
    await apiOperations(() => deletePlaylist(playlist.id), reload, (message) =>
      setAlert({ title: `Couldn't delete ${playlist.name}`, message, buttons: [{ text: 'OK', style: 'primary' }] }),
    );
    setDeletingIds((ids) => ids.filter((id) => id !== playlist.id));
  }

  const onRefresh = () => {
    setRefreshing(true);
    reload();
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.heading}>Your Library</Text>
        <Pressable onPress={() => setShowCreateDialog(true)} accessibilityLabel="Create playlist" hitSlop={12}>
          <Ionicons name="add" size={28} color={colors.textPrimary} />
        </Pressable>
      </View>

      {(playlistsError && !loading) && playlists.length == 0 ? (
        <View style={styles.empty}>
          <View style={styles.messageText}>
            <Text style={styles.emptyText}>Couldn't load your playlists</Text>
            <Text style={styles.hint}>Check your connection and try again.</Text>
          </View>
          <Pressable onPress={() => {reload()}} style={({ pressed }) => [styles.emptyButton, pressed && { opacity: 0.7 }]}>
            <Text style={styles.emptyButtonText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.content}>
          {playlistsError && playlists.length != 0 && (
            <ErrorBanner message="Couldn't Load Playlist" onRetry={onRefresh} />

         ) }
          <FlatList
            data={playlists}
            keyExtractor={(p) => String(p.id)}
            renderItem={({ item }) => {
              const deleting = deletingIds.includes(item.id);
              return (
                <Pressable
                  style={[styles.row, deleting && styles.rowDeleting]}
                  onPress={() => router.push(`/playlist/${item.id}`)}
                  disabled={deleting}
                >
                  <PlaylistArtwork playlistId={item.id} size={64} />
                  <View style={styles.rowText}>
                    <Text style={styles.name} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.subtitle}>{deleting ? 'Deleting…' : `Playlist • ${songCount(item.song_count)}`}</Text>
                  </View>
                  {deleting ? (
                    <ActivityIndicator size="small" color={colors.textPrimary} />
                  ) : (
                    <Pressable onPress={() => openMenu(item)} accessibilityLabel={`More options for ${item.name}`} hitSlop={12}>
                      <Ionicons name="ellipsis-vertical" size={20} color={colors.textSecondary} />
                    </Pressable>
                  )}
                </Pressable>
              );
            }}
            ListEmptyComponent={
               loading && playlists.length == 0 ? <ActivityIndicator style={styles.spinner} size="large" color={colors.accent} /> : <EmptyPlaylist onCreate={() => setShowCreateDialog(true)} />
            }
            contentContainerStyle={styles.listContent}
            refreshing={refreshing}
            onRefresh={onRefresh}
          />
        </View>
      )

      }


      {showCreateDialog && (
        <FormDialog
          title="Create playlist"
          fields={[{ label: 'Name', maxLength: 30 }]}
          confirmLabel="Save"
          onDismiss={() => {
            setShowCreateDialog(false);
            setErrorMessage("");
          }}
          onConfirm={async ([name]) => {
            setDisabledButtons(true);
            if(await apiOperations(() => createPlaylist(name), reload, setErrorMessage)) {
              setShowCreateDialog(false);
              setDisabledButtons(false);
              setErrorMessage("");
            }else {
              setDisabledButtons(false);
            }

          }}
          disabled={disabledButtons}
          errorMessage={errorMessage}
        />
      )}

      {renaming && (
        <FormDialog
          title="Rename playlist"
          fields={[{ label: 'Name', initialValue: renaming.name, maxLength: 30 }]}
          confirmLabel="Save"
          onDismiss={() => {
            setRenaming(null);
            setErrorMessage("");
          }}
          onConfirm={async ([name]) => {
            const playlist = renaming;
            setDisabledButtons(true);
            if(await apiOperations(() => renamePlaylist(playlist.id, name), reload, setErrorMessage)) {
              setShowCreateDialog(false);
              setDisabledButtons(false);
              setErrorMessage("")
              setRenaming(null);
            }else {
              setDisabledButtons(false);
            }
          }}
          disabled={disabledButtons}
          errorMessage={errorMessage}
        />
      )}

      {alert && <AlertDialog {...alert} onDismiss={() => setAlert(null)} />}
    </SafeAreaView>
  );
}

function EmptyPlaylist({onCreate}: {onCreate: () => void}) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyText}>Your Library is Empty. Create one</Text>
      <Pressable onPress={onCreate} style={({ pressed }) => [styles.emptyButton, pressed && { opacity: 0.7 }]}>
        <Text style={styles.emptyButtonText}>Create one</Text>
      </Pressable>
    </View>
  )
}

async function apiOperations<T>(operation: () => Promise<T>, reload: () => Promise<T>, setError: (message: string) => void) {
  try {
    const response = await operation();
    await reload();
    return true;
  } catch (error) {
    if(error instanceof ApiError) {
      console.log(`Server responded with ${error.status}:`, error.message);
      setError(error.message);
      // The item is already gone, so the list on screen is out of date.
      if (error.status === 404) await reload();
      return false;
    }
    console.log("APIOPERATINS: ", error);
    setError(messageFor(error));
    return false;
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  heading: { flex: 1, color: colors.textPrimary, fontSize: 24, fontWeight: 'bold' },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, gap: 12 },
  rowDeleting: { opacity: 0.5 },
  content: { flex: 1 },
  rowText: { flex: 1, gap: 2 },
  name: { color: colors.textPrimary, fontSize: 16 },
  subtitle: { color: colors.textSecondary, fontSize: 14 },
  listContent: { flexGrow: 1 },
  spinner: { flex: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20, paddingHorizontal: 32 },
  emptyText: { color: colors.textPrimary, fontSize: 18, fontWeight: 'bold', textAlign: 'center' },
  messageText: { alignItems: 'center', gap: 8 },
  hint: { color: colors.textSecondary, fontSize: 14, textAlign: 'center' },
  emptyButton: { backgroundColor: colors.accent, borderRadius: 500, paddingHorizontal: 32, paddingVertical: 14 },
  emptyButtonText: { color: '#000000', fontSize: 16, fontWeight: 'bold' },
});
