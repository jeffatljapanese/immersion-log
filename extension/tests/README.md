# Tests

These run the extension in a mock Netflix page and the built app in jsdom (no browser needed). They check subtitle
parsing (ruby, ticks and clock times), tap lookups, pausing, saving words, watch time, the on-screen fallback, and the
hand-over to the app, and watch time on YouTube, Twitch and Crunchyroll (languages, the once-per-channel question, muted video, ads, background tabs).

    cd extension/tests && npm i jsdom@24 fake-indexeddb && node test-netflix.js && node test-dom.js && node test-bridge.js && node test-watch.js

Build first (`python3 src/build.py` and `python3 extension/build.py`). They can't reach live Netflix.
