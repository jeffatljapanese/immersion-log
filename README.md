# Immersion Log

Installable study tracker for ATLJapanese students. Live at https://jeffatljapanese.github.io/immersion-log/

- Each student signs in with Google. Their log is saved to a sheet called "Immersion Log" in their own Google Drive (drive.file access only).
- Works offline and installs to the home screen on phones and laptops.

## Making changes
1. Edit the files in `src/`, then run `python3 src/build.py` to rebuild `index.html`.
2. Bump `VERSION` in `sw.js` so installed apps pick up the update. Students see "A new version is ready" with a Refresh button.
3. Commit and push to `main`. GitHub Pages publishes it in about a minute.

## Google sign-in
Google Cloud project "Immersion Log" (immersion-log-517503) on jeffatljapanese@gmail.com. OAuth web client ID is in `src/sync.js`. Authorized JavaScript origin: https://jeffatljapanese.github.io
