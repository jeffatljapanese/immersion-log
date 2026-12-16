# Tsumiage extension

A Chrome extension that works with Tsumiage. (It was called Tsumiage for Netflix; the download keeps that file name.)

- **Listening time:** minutes of Japanese video on Netflix, YouTube (also Shorts and YouTube videos embedded on other sites), Crunchyroll, Twitch and sites you add go to Listening for that day as sessions you can see and fix in Stats > History, and to a title on the Titles tab if its name matches. Time counts only while a video plays with sound, and not during YouTube or Twitch ads.
- **Language:** YouTube's automatic captions or the audio track playing say whether a video is in Japanese, Twitch's 日本語 tag does on Twitch, and a "Dub" in the title rules a Crunchyroll episode out. When a site doesn't say, the extension asks once per channel or series and remembers. The toolbar button lists the answers so a wrong one can be changed.
- **Tabs behind others:** a video playing in a tab behind others counts as Listening too.
- **Other sites:** on any other site with Japanese video, click the toolbar button, then **Count** and the site's name. Chrome asks you to allow that site.
- **YouTube captions in Tsumiage:** in Tsumiage's own YouTube player, the video's Japanese captions (ones a person made, or YouTube's auto captions when that's all there is) show as the app's tappable subtitle line, and YouTube's caption box is hidden.

On Netflix:

- **Tap lookups:** turn on Japanese subtitles and tap any word to see it in the dictionary (the same JMdict lookups as the app). The video pauses while the popup is open and plays again when you close it. Hold Shift and point to look up without pausing.
- **Save words:** + Add saves the word with the subtitle line it came from. It goes into your cards on the Words tab the next time Tsumiage is open in the same Chrome.

On Tadoku (tadoku.org):

- **Read text:** on a book's page, click **Read text** at the bottom right, then drag a box around words on a page of the book. The text shows as a line you can tap for the dictionary, with **+ Add** and ▶ as on Netflix. Click **Done** or press Esc to stop drawing boxes. The first time, the text reader downloads about 120 MB, and Chrome keeps it after that.
- Time on Tadoku is counted by Tsumiage's own timer (open the book with **Read** in Tsumiage), not by the extension.

It works in Chrome, Edge and Brave on a computer. Phone and TV apps don't allow extensions.

## Install

1. Download [tsumiage-for-netflix.zip](https://tsumiage.atljapanese.com/extension/tsumiage-for-netflix.zip) and unzip it.
2. In Chrome, open `chrome://extensions`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and pick the `tsumiage-for-netflix` folder.
5. Click the puzzle piece in the toolbar and pin **Tsumiage**.

Keep the folder where it is. Chrome runs the extension from it.

## Use it

1. Play something on Netflix and pick **Japanese** subtitles in Netflix's subtitle menu.
2. Tap a word. Tap **+ Add** to save it, or ▶ to hear it.
3. Open [Tsumiage](https://tsumiage.atljapanese.com) in the same Chrome. Saved words and minutes go in by themselves, and sync to your sheet if you're signed in.

The toolbar button has switches for video time on each site and for Netflix's Tap lookups, Furigana and Pause on tap, lists the sites you added, and shows what's waiting to go into Tsumiage.

## YouTube in Tsumiage

Open a video from Tsumiage's Immersion tab and press play. Once the player downloads the video's Japanese captions, they show as Tsumiage's subtitle line, with tap lookups, Line, Replay and Loop. A subtitle file you added yourself still comes first. Videos with no Japanese captions on YouTube show nothing extra.

## Update

Download the zip again, replace the old folder with the new one, then click the reload arrow on the extension's card in `chrome://extensions`.

## How it works (for whoever maintains it)

- `page.js` runs in the Netflix page and reads Netflix's own player (`netflix.appContext.state.playerApp`): the title, the subtitle track you picked, and the subtitle file's address, which it finds by looking for `{type: 'timedtext', urls: [...]}` in the player's state. The idea of reading the player this way comes from asbplayer; no asbplayer code is used.
- `netflix.js` downloads that subtitle file (TTML / IMSC 1.1, with furigana as ruby), draws its own tappable subtitles over the video and hides Netflix's. If Netflix's player can't be read, it copies the subtitles Netflix draws on screen instead, leaving out small furigana text.
- `dict.js` is built from the app's `src/lookup.js` by `build.py`, so lookups match the app. `background.js` fetches dictionary pieces from tsumiage.atljapanese.com and keeps a copy.
- `background.js` keeps saved words and watch seconds (by date and show) in `chrome.storage.local`. `bridge.js` runs on the Tsumiage site and hands them to the app (`src/ext.js`) with `window.postMessage`. Each batch has a token so it's only added once; anything the app doesn't confirm within a minute goes back in the queue.
- `youtube.js` runs inside YouTube's embedded player only when that player sits in a Tsumiage page (checked with `location.ancestorOrigins`). YouTube doesn't let other sites read captions, so it copies each caption file the player itself downloads from `/api/timedtext` (json3, srv1, srv3 or WebVTT) and posts the lines to the Tsumiage page. The app (`src/immersion.js`, `ycTake`) takes them only from its own player frame, asks the player for the Japanese track, and asks this script to hide YouTube's caption box.
- Netflix watch time counts only while the video is playing in a visible tab with Japanese audio (or Japanese subtitles, if the audio language can't be read).
- `watch.js` counts the other sites, in every frame (Crunchyroll's player is in a frame from static.crunchyroll.com; the page around it tells the worker the series). `ytpage.js` runs in YouTube's page and reads its player (`getPlayerResponse()`) for the channel, title and automatic-caption language. A YouTube video embedded in the Tsumiage app isn't counted, since the app logs its own player. Sites you add are registered with `chrome.scripting.registerContentScripts` after Chrome grants that site.
- Time goes to the worker as sessions (`q.s`, an id, day, start, end, seconds, site, channel). Time on a channel nobody has answered for waits in `q.p`, up to 6 hours a channel. The app gets whole minutes; a finished session rounds 30 seconds or more up to a minute.

- `tadoku.js` runs on tadoku.org book pages. When the student draws a box, it finds the page picture under it, crops that part on a canvas in the page (Tadoku's pictures come from tadoku.org, so the canvas can read them), shrinks it to 224 by 224 in gray and sends it to `ocr.html`, an offscreen page the worker opens (`ocrUp`). `ocr.js` there runs manga-ocr (the same models as the app's manga reader) with onnxruntime-web from `ort/` (MIT license, unchanged from the npm package). The models download from Hugging Face once and stay in the Cache API. Nothing leaves the computer except that model download. The extension doesn't count time on Tadoku, so it isn't counted twice with Tsumiage's timer.

After changing `src/lookup.js` or anything here, run `python3 extension/build.py` to rebuild `dict.js` and the zip, and raise `version` in `manifest.json`.
