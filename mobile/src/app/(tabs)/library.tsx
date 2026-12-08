import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { createPlaylist, deletePlaylist, getPlaylists, PlaylistSummary, renamePlaylist } from '../../api/client';
import { FormDialog } from '../../components/FormDialog';
import { PlaylistArtwork } from '../../components/PlaylistArtwork';
import { colors } from '../../theme';

export default function LibraryScreen() {
  const [playlists, setPlaylists] = useState<PlaylistSummary[]>([]);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [renaming, setRenaming] = useState<PlaylistSummary | null>(null);

  async function reload() {
    setPlaylists(await getPlaylists());
  }

  useEffect(() => {
    reload();
  }, []);

  function openMenu(playlist: PlaylistSummary) {
    Alert.alert(playlist.name, undefined, [
      { text: 'Rename', onPress: () => setRenaming(playlist) },
      {
        text: 'Delete',
        onPress: async () => {
          await deletePlaylist(playlist.id);
          await reload();
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.heading}>Your Library</Text>
        <Pressable onPress={() => setShowCreateDialog(true)} accessibilityLabel="Create playlist" hitSlop={12}>
          <Ionicons name="add" size={28} color={colors.textPrimary} />
        </Pressable>
      </View>

      <FlatList
        data={playlists}
        keyExtractor={(p) => String(p.id)}
        renderItem={({ item }) => (
          <Pressable style={styles.row} onPress={() => router.push(`/playlist/${item.id}`)}>
            <PlaylistArtwork playlistId={item.id} size={64} />
            <View style={styles.rowText}>
              <Text style={styles.name} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.subtitle}>Playlist • {item.song_count} songs</Text>
            </View>
            <Pressable onPress={() => openMenu(item)} accessibilityLabel={`More options for ${item.name}`} hitSlop={12}>
              <Ionicons name="ellipsis-vertical" size={20} color={colors.textSecondary} />
            </Pressable>
          </Pressable>
        )}
      />

      {showCreateDialog && (
        <FormDialog
          title="Create playlist"
          fields={[{ label: 'Name' }]}
          confirmLabel="Save"
          onDismiss={() => setShowCreateDialog(false)}
          onConfirm={async ([name]) => {
            setShowCreateDialog(false);
            await createPlaylist(name);
            await reload();
          }}
        />
      )}

      {renaming && (
        <FormDialog
          title="Rename playlist"
          fields={[{ label: 'Name', initialValue: renaming.name }]}
          confirmLabel="Save"
          onDismiss={() => setRenaming(null)}
          onConfirm={async ([name]) => {
            const playlist = renaming;
            setRenaming(null);
            await renamePlaylist(playlist.id, name);
            await reload();
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  heading: { flex: 1, color: colors.textPrimary, fontSize: 24, fontWeight: 'bold' },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, gap: 12 },
  rowText: { flex: 1, gap: 2 },
  name: { color: colors.textPrimary, fontSize: 16 },
  subtitle: { color: colors.textSecondary, fontSize: 14 },
});
