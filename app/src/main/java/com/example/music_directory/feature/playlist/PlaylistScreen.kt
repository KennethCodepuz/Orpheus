package com.example.music_directory.feature.playlist

import android.util.Log
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.DialogProperties
import com.example.music_directory.data.ApiClient
import com.example.music_directory.data.PlaylistDetail
import com.example.music_directory.data.Song
import com.example.music_directory.ui.components.PlaylistArtwork
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun PlaylistScreen(playlistId: Int, onBack: () -> Unit, modifier: Modifier = Modifier) {
    var playlist by remember { mutableStateOf<PlaylistDetail?>(null) }
    var playlistDeleted by remember { mutableStateOf(false) }
    var showAddDialog by rememberSaveable() { mutableStateOf(false) }
    var fetchingSongErrorMessage by remember { mutableStateOf("") }
    val scope = rememberCoroutineScope()
    var processing by remember { mutableStateOf(false) }
    var errorMessage by remember { mutableStateOf("") }
    val snackbarHostState = remember { SnackbarHostState() }
    var fetchingSongs by remember { mutableStateOf(false) }

    suspend fun reload() {
        try {
            playlist = ApiClient.getPlaylist(playlistId)
            playlistDeleted = playlist == null
            fetchingSongErrorMessage = ""
            fetchingSongs = false
        }catch (e: CancellationException) {
            throw e
        }catch (e: Exception) {
            Log.e("PlaylistScreen", "Failed to load Playlist songs", e)
            fetchingSongErrorMessage = "Failed to load songs"
            fetchingSongs = false

            if (playlist != null) {
                scope.launch { snackbarHostState.showSnackbar("Couldn't refresh your playlists. Check your connection.") }
            }
        }
    }

    LaunchedEffect(playlistId) {
        fetchingSongs = true
        reload()
    }

    Box(modifier = modifier.fillMaxSize()) {
        Column{
            IconButton(onClick = onBack, modifier = Modifier.padding(4.dp)) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back")
            }

            LazyColumn {
                if (fetchingSongs) {
                    item {
                        Box(
                            modifier = Modifier.fillParentMaxSize(),
                            contentAlignment = Alignment.Center
                        ) {
                            CircularProgressIndicator(color = MaterialTheme.colorScheme.primary)
                        }
                    }
                } else {
                    val current = playlist

                    if (current != null) {
                        item {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 16.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                            ) {
                                PlaylistArtwork(playlistId = current.id, size = 220.dp)
                            }
                            Text(
                                current.name,
                                style = MaterialTheme.typography.headlineMedium,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.padding(
                                    start = 16.dp,
                                    end = 16.dp,
                                    top = 24.dp
                                ),
                            )
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(start = 16.dp, end = 16.dp, top = 4.dp, bottom = 8.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text(
                                    "Playlist • ${current.songs.size} songs",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.weight(1f),
                                )
                                Button(onClick = { showAddDialog = true }) {
                                    Icon(Icons.Filled.Add, contentDescription = null)
                                    Text("Add song", modifier = Modifier.padding(start = 4.dp))
                                }
                            }
                        }
                        if (current.songs.isEmpty()) {
                            item {
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(vertical = 48.dp),
                                    contentAlignment = Alignment.Center,
                                ) {
                                    Text(
                                        text = "Add a song",
                                        style = MaterialTheme.typography.titleLarge,
                                        fontWeight = FontWeight.Bold,
                                        textAlign = TextAlign.Center,
                                    )
                                }
                            }
                        }
                        items(current.songs) { song ->
                            SongRow(
                                song = song,
                                onRemove = {
                                    scope.launch {
                                        apiOperation(
                                            { ApiClient.deleteSong(song.id) },
                                            { reload() },
                                            onSuccess = { },
                                            onError = {
                                                scope.launch {
                                                    snackbarHostState.showSnackbar(
                                                        "Couldn't delete ${song.title}"
                                                    )
                                                }
                                            })
                                    }
                                },
                            )
                        }
                    } else {
                        if(playlistDeleted) {
                            item {
                                Column(
                                    modifier = Modifier
                                        .fillParentMaxSize()
                                        .padding(horizontal = 32.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.Center,
                                ) {
                                    Text(
                                        text = "Playlist got deleted",
                                        style = MaterialTheme.typography.titleLarge,
                                        fontWeight = FontWeight.Bold,
                                        textAlign = TextAlign.Center,
                                    )
                                    Button(
                                        onClick = onBack,
                                        modifier = Modifier.padding(top = 24.dp),
                                        contentPadding = PaddingValues(
                                            horizontal = 32.dp,
                                            vertical = 12.dp
                                        ),
                                    ) {
                                        Text("Go Back", fontWeight = FontWeight.Bold)
                                    }
                                }
                            }
                        }else {
                            item {
                                Column(
                                    modifier = Modifier
                                        .fillParentMaxSize()
                                        .padding(horizontal = 32.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.Center,
                                ) {
                                    Text(
                                        text = fetchingSongErrorMessage,
                                        style = MaterialTheme.typography.titleLarge,
                                        fontWeight = FontWeight.Bold,
                                        textAlign = TextAlign.Center,
                                    )
                                    Button(
                                        onClick = {
                                            scope.launch {
                                                fetchingSongs = true
                                                reload()
                                            }
                                        },
                                        modifier = Modifier.padding(top = 24.dp),
                                        contentPadding = PaddingValues(
                                            horizontal = 32.dp,
                                            vertical = 12.dp
                                        ),
                                    ) {
                                        Text("Try again", fontWeight = FontWeight.Bold)
                                    }
                                }
                            }
                        }

                    }
                }
            }

        }
        SnackbarHost(snackbarHostState, modifier = Modifier.align(Alignment.BottomCenter))
    }

    if (showAddDialog) {
        AddSongDialog(
            onDismiss = {
                showAddDialog = false
                errorMessage = ""
            },
            onConfirm = { title, artist ->
                processing = true
                scope.launch {
                    apiOperation({ ApiClient.addSong(playlistId, title, artist) }, { reload() },
                        onSuccess = {
                            showAddDialog = false
                            processing = false
                            errorMessage = ""
                        }, onError = { message ->
                            errorMessage = message
                            processing = false
                        })
                }
            },
            processing = processing,
            errorMessage = errorMessage
        )
    }
}

@Composable
private fun SongRow(song: Song, onRemove: () -> Unit) {
    var menuOpen by remember { mutableStateOf(false) }

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(start = 16.dp, top = 6.dp, bottom = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(song.title, style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(
                song.artist,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
        Box {
            IconButton(onClick = { menuOpen = true }) {
                Icon(Icons.Filled.MoreVert, contentDescription = "More options for ${song.title}")
            }
            DropdownMenu(expanded = menuOpen, onDismissRequest = { menuOpen = false }) {
                DropdownMenuItem(text = { Text("Remove from playlist") }, onClick = { menuOpen = false; onRemove() })
            }
        }
    }
}

@Composable
private fun AddSongDialog(onDismiss: () -> Unit, onConfirm: (String, String) -> Unit, processing: Boolean, errorMessage: String) {
    var title by remember { mutableStateOf("") }
    var artist by remember { mutableStateOf("") }
    AlertDialog(
        properties = DialogProperties(
            dismissOnClickOutside = !processing,
            dismissOnBackPress = !processing,
        ),
        onDismissRequest = onDismiss,
        title = { Text("Add song") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Title") }, singleLine = true)
                OutlinedTextField(value = artist, onValueChange = { artist = it }, label = { Text("Artist") }, singleLine = true)
                if(errorMessage.isNotBlank()) {
                    Text(text = errorMessage, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
                }
            }
        },
        confirmButton = { TextButton(onClick = { onConfirm(title, artist) }, enabled = !processing) { Text("Add") } },
        dismissButton = { TextButton(onClick = onDismiss, enabled = !processing) { Text("Cancel") } },
    )
}

suspend private fun apiOperation(operation: suspend () -> Unit, reload: suspend () -> Unit, onSuccess: () -> Unit, onError: (String) -> Unit) {
    try {
        operation()
        delay(5000)
        reload()
        onSuccess()
    }catch (e: CancellationException){
        throw e
    }catch (e: Exception) {
        onError("Something went wrong")
        Log.e("PlaylistScreen","Can't connect to the server", e)
    }
}