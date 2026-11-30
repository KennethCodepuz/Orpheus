package com.example.music_directory.feature.library

import android.util.Log
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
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
import com.example.music_directory.data.PlaylistSummary
import com.example.music_directory.ui.components.PlaylistArtwork
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch

@Composable
fun LibraryScreen(onPlaylistClick: (Int) -> Unit, modifier: Modifier = Modifier) {
    var playlists by remember { mutableStateOf(listOf<PlaylistSummary>()) }
    var playlistsError by remember { mutableStateOf("")}
    var fetchingPlaylists by remember { mutableStateOf(false) }
    var showCreateDialog by rememberSaveable { mutableStateOf(false) }
    var renaming by remember { mutableStateOf<PlaylistSummary?>(null) }
    val scope = rememberCoroutineScope()
    var errorMessage by remember { mutableStateOf("") }
    var processing by remember { mutableStateOf(false)}
    val snackbarHostState = remember { SnackbarHostState() }

    suspend fun reload() {
        try {
            playlists = ApiClient.getPlaylists()
            playlistsError = ""
            fetchingPlaylists = false
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Log.e("LibraryScreen", "Failed to load playlists", e)
            playlistsError = "Failed to load playlists"
            fetchingPlaylists = false
            // the list stays on screen with old data, so tell the user it didn't refresh
            if (playlists.isNotEmpty()) {
                scope.launch { snackbarHostState.showSnackbar("Couldn't refresh your playlists. Check your connection.") }
            }
        }
    }

    LaunchedEffect(Unit) {
        fetchingPlaylists = true
        reload()
    }

    Box(modifier = modifier.fillMaxSize()) {
        Column {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(start = 16.dp, end = 4.dp, top = 16.dp, bottom = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    "Your Library",
                    style = MaterialTheme.typography.headlineSmall,
                    fontWeight = FontWeight.Bold,
                    modifier = Modifier.weight(1f),
                )
                IconButton(onClick = { showCreateDialog = true }) {
                    Icon(Icons.Filled.Add, contentDescription = "Create playlist")
                }
            }

            LazyColumn {
                if(fetchingPlaylists) {
                    item {
                        Box(modifier = Modifier.fillParentMaxSize(), contentAlignment = Alignment.Center) {
                            CircularProgressIndicator(color = MaterialTheme.colorScheme.primary)
                        }
                    }
                }else {
                    if(playlistsError.isBlank() && playlists.isEmpty()) {
                        item {
                            Column(
                                modifier = Modifier
                                    .fillParentMaxSize()
                                    .padding(horizontal = 32.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.Center,
                            ) {
                                Text(
                                    text = "Create your first playlist",
                                    style = MaterialTheme.typography.titleLarge,
                                    fontWeight = FontWeight.Bold,
                                    textAlign = TextAlign.Center,
                                )
                                Text(
                                    text = "It's easy, we'll help you.",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    textAlign = TextAlign.Center,
                                    modifier = Modifier.padding(top = 8.dp),
                                )
                                Button(
                                    onClick = { showCreateDialog = true },
                                    modifier = Modifier.padding(top = 24.dp),
                                    contentPadding = PaddingValues(horizontal = 32.dp, vertical = 12.dp),
                                ) {
                                    Text("Create playlist", fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }else if(playlists.isNotEmpty()) {
                        items(playlists) { playlist ->
                            PlaylistRow(
                                playlist = playlist,
                                onClick = { onPlaylistClick(playlist.id) },
                                onRename = { renaming = playlist },
                                onDelete = {
                                    scope.launch {
                                        apiOperation({ ApiClient.deletePlaylist(playlist.id) },{ reload() }, onSuccess = { },
                                            onError = {
                                                scope.launch { snackbarHostState.showSnackbar("Couldn't delete ${playlist.name}") }
                                            })
                                    }
                                },
                            )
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
                                    text = playlistsError,
                                    style = MaterialTheme.typography.titleLarge,
                                    fontWeight = FontWeight.Bold,
                                    textAlign = TextAlign.Center,
                                )
                                Text(
                                    text = "Check your connection and try again.",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    textAlign = TextAlign.Center,
                                    modifier = Modifier.padding(top = 8.dp),
                                )
                                Button(
                                    onClick = {
                                        scope.launch {
                                            fetchingPlaylists = true
                                            reload()
                                        }},
                                    modifier = Modifier.padding(top = 24.dp),
                                    contentPadding = PaddingValues(horizontal = 32.dp, vertical = 12.dp),
                                ) {
                                    Text("Try again", fontWeight = FontWeight.Bold)
                                    }
                                }
                            }
                        }
                    }

                }
        }
        SnackbarHost(snackbarHostState, modifier = Modifier.align(Alignment.BottomCenter))
    }

    if (showCreateDialog) {
        NameDialog(
            title = "Create playlist",
            initialName = "",
            onDismiss = {
                showCreateDialog = false
                errorMessage = ""
            },
            onConfirm = { name ->
                processing = true
                scope.launch {
                    apiOperation({ ApiClient.createPlaylist( name) },{ reload() },
                        onSuccess = {
                                showCreateDialog = false
                                processing = false
                                errorMessage = ""
                        },
                        onError = { message ->
                            errorMessage = message
                            processing = false
                        }
                    )
                }
            },
            errorMessage = errorMessage,
            processing = processing
        )
    }

    renaming?.let { playlist ->
        NameDialog(
            title = "Rename playlist",
            initialName = playlist.name,
            onDismiss = {
                renaming = null
                errorMessage = ""
            },
            onConfirm = { name ->
                processing = true
                scope.launch {
                    apiOperation({ ApiClient.renamePlaylist(playlist.id, name) },{ reload() },
                        onSuccess = {
                            renaming = null
                            processing = false
                            errorMessage = ""
                        },
                        onError = { message ->
                            errorMessage = message
                            processing = false
                        }
                    )
                }
            },
            errorMessage = errorMessage,
            processing = processing
        )
    }
}

@Composable
private fun PlaylistRow(
    playlist: PlaylistSummary,
    onClick: () -> Unit,
    onRename: () -> Unit,
    onDelete: () -> Unit,
) {
    var menuOpen by remember { mutableStateOf(false) }

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick)
            .padding(start = 16.dp, top = 8.dp, bottom = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        PlaylistArtwork(playlistId = playlist.id, size = 64.dp)
        Spacer(Modifier.width(12.dp))
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
                playlist.name,
                style = MaterialTheme.typography.titleMedium,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                "Playlist • ${playlist.songCount} songs",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        Box {
            IconButton(onClick = { menuOpen = true }) {
                Icon(Icons.Filled.MoreVert, contentDescription = "More options for ${playlist.name}")
            }
            DropdownMenu(expanded = menuOpen, onDismissRequest = { menuOpen = false }) {
                DropdownMenuItem(text = { Text("Rename") }, onClick = { menuOpen = false; onRename() })
                DropdownMenuItem(text = { Text("Delete") }, onClick = { menuOpen = false; onDelete() })
            }
        }
    }
}

@Composable
private fun NameDialog(
    title: String,
    initialName: String,
    onDismiss: () -> Unit,
    onConfirm: (String) -> Unit,
    errorMessage: String,
    processing: Boolean
) {
    var name by remember { mutableStateOf(initialName) }
    AlertDialog(
        properties = DialogProperties(
            dismissOnClickOutside = !processing,
            dismissOnBackPress = !processing,
        ),
        onDismissRequest = onDismiss,
        title = { Text(title) },
        text = {
            Column {
                OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Name") }, singleLine = true)
                if(errorMessage.isNotBlank()) {
                    Text(text = errorMessage, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
                }
            }
        },
        confirmButton = { TextButton(onClick = { onConfirm(name) }, enabled = !processing) { Text("Save") } },
        dismissButton = { TextButton(onClick = onDismiss, enabled = !processing) { Text("Cancel") } },

    )
}

suspend private fun apiOperation(operation: suspend () -> Unit, reload: suspend () -> Unit, onSuccess: () -> Unit, onError: (String) -> Unit) {
    try {
        operation()
        reload()
        onSuccess()
    }catch (e: CancellationException){
        throw e
    }catch (e: Exception) {
        onError("Something went wrong")
        Log.e("LibraryScreen","Can't connect to the server", e)
    }
}
