# Tsumiage (積み上げ)

A study tracker for Japanese learners, made by ATLJapanese. 積み上げ means "stacking up": log a little immersion every day and watch it add up.

Open the app: https://tsumiage.atljapanese.com

## What it does
- Log listening, reading, and SRS time, plus the shows, games, and books you're working through
- Set your own daily goal, plus monthly and yearly goals if you like, and keep a streak going
- See every session in Stats > History, and fix or delete any of them
- Track your stage on the ATLJapanese learning path
- Keep a log for your book club
- Check off each Genki chapter: grammar drills, dialogue video, two graded readers, My Kikitori listening (Genki I), workbook and review, with mock JLPT N5 and N4 at the end of each book
- See your 7-day, 30-day, and past-year averages, where your time goes (sources, time of day, session length), and your next hours milestone with a projected date
- Open a book, video or podcast on another site from Immersion and the timer starts. In Chrome and Edge on a computer, a small timer window stays on top of the other site with Pause and Save; elsewhere the timer shows at the top of Tsumiage
- Make a recap picture of a week, month, year or all time to save, copy or share
- Installs to the home screen on phones and laptops, and works offline
- The Tsumiage extension for Chrome: logs Japanese watch time on Netflix, YouTube, Crunchyroll, Twitch and sites you add, and on Netflix lets you tap subtitles to look words up and save them to your cards. See [extension/README.md](extension/README.md)

Your log is saved to a sheet called "Tsumiage" in your own Google Drive (drive.file access only). There's no server, and nobody else can see your data unless you share the sheet. See the [privacy page](https://tsumiage.atljapanese.com/privacy.html).

## Making changes
1. Edit the files in `src/`, then run `python3 src/build.py` to rebuild `index.html`.
2. Bump `VERSION` in `sw.js` so installed apps pick up the update. Students see "A new version is ready" with a Refresh button.
3. If you changed `src/lookup.js` or anything in `extension/`, run `python3 extension/build.py` too.
4. Commit and push to `main`. GitHub Pages publishes it in about a minute.

## Google sign-in
Google Cloud project on jeffatljapanese@gmail.com. OAuth web client ID is in `src/sync.js`. Authorized JavaScript origins: https://tsumiage.atljapanese.com and https://jeffatljapanese.github.io. The book search API key allows the same two sites. The domain is a CNAME record in Squarespace DNS for atljapanese.com.

## Study with ATLJapanese
This app was made for ATLJapanese, an online Japanese school built around a Discord community. If you want to join the Discord or support the school, you can do both through Patreon: https://www.patreon.com/cw/atljapanese/membership
