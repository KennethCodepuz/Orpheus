# Library retry shows the full-screen spinner

When loading playlists fails, the Library screen shows an error with a Try again button. Tapping it gave no feedback: `loading` was only `true` on mount, and the error branch was checked before the spinner, so a slow retry looked like nothing happened.

**Decision.** `reload()` sets `loading` to `true` at the start of every attempt (and `finally` sets it back to `false`). The error screen only shows when `playlistsError && !loading`, so a retry replaces the error with the same full-screen spinner as the first load.

**Alternatives considered.**
- Set `loading` in the Try again `onPress` instead of `reload()`: only covers that one button, and every other caller would need the same line.
- Clear `playlistsError` at the start of each attempt instead of checking `!loading` in the JSX: also works, but throws away the fact that the last attempt failed.
- Keep the error screen and show a spinner inside the Try again button: less layout jump, but needs a second loading UI.

**Consequences.** `reload()` also runs after create and rename, so `loading` flips there too. It's invisible today because the spinner only shows when the list is empty. If a spinner is ever shown over a non-empty list, those refreshes will flash it, and the "first load" and "refresh" states will need to be separate.
