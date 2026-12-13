# CodeMaster++

CodeMaster++ is a browser-based Phaser adventure for learning C++ pointers. Explore Kota Jelasin and Ayutthaya, complete quizzes, collect story items, and rescue Princess Saadong.

The lightweight account page loads before Phaser. Sign in or create an account to play; a valid existing account session continues directly to the game. The game is designed for landscape play on phones and tablets and offers a fullscreen control where the browser supports it.

**Development of a Web-Based Game for Learning C++ Programming**

## Run locally

Serve this project folder with a local web server; browser modules do not work reliably when `index.html` is opened directly from disk.

- In VS Code, install/use **Live Server**, right-click `index.html`, and choose **Open with Live Server**.
- Keep `index.html`, `phaser.js`, `src/`, and `assets/` together in this project folder.

## Check module imports

Run the built-in import audit from this project folder after changing JavaScript modules. It checks exact local file casing and verifies each named import against the module's exports:

```sh
node tools/check-imports.mjs
```

It checks local module paths and named exports used by `src/` and scripts in `index.html`; it does not require npm packages.

## Loading and memory

- The sign-in page is plain HTML and CSS. It does not start Phaser or load the game backgrounds before the player continues.
- Phaser is loaded only after sign-in, sign-up, or a valid saved account session is accepted.
- Full-screen backgrounds use resized WebP copies. Only the images needed by the current area are loaded; backgrounds from previous areas are released.
- Long music, ambience, the serunai, and victory/game-over tracks stream through HTML audio rather than being decoded into Phaser's in-memory audio buffers. Short effects load into Phaser only when first used.
- Source art remains in the repository. `.vercelignore` leaves unused source-size duplicates and design references out of the Vercel deployment.
- Add `?debug=1` to the URL to log texture counts, active tweens, and browser heap usage when supported.

## Deploy on Vercel

This is a static HTML/JavaScript project, not a Next.js app.

1. Import the GitHub repository into Vercel.
2. Set **Root Directory** to `MasterCode++` because the project files are inside that repository folder.
3. Choose **Other** as the framework. Leave **Build Command** blank and use the project root as the output directory (`.`).
4. Deploy. Pushes to the connected production branch will trigger new deployments.

## Controls

- **Arrow keys:** move around the map.
- **WASD:** move around the map.
- **Touchscreen:** press and hold a direction on the on-screen D-pad; use **E / Interact** near a destination.
- **E:** enter a location or interact when the prompt appears.
- **Enter** or click **Continue:** advance dialogue.
- **C:** open the Raja Abdullah mission checklist.
- **P** or **Progress:** open progress and inventory.
- **Esc:** return to the main menu.

## Adventure flow

1. Start at home, leave through the hallway, and follow the Hulubalang to meet Raja Abdullah.
2. Visit Pak Yong and answer all 10 pointer questions correctly to earn 100 coins and XP.
3. Visit Tok Wak’s Garden and answer all 5 questions correctly to obtain Bunga Melur and earn 50 coins.
4. Buy a Kijang at the village shop for 135 coins.
5. Buy a boat ticket for 15 coins at Kota Jelasin Harbor and travel to Ayutthaya.
6. Go through Ayutthaya Harbor and the Siam Palace. Offer the Kijang to King Narai as tribute.
7. Complete the pointer coding challenge to defeat King Narai, then collect the Cucuk Sanggul and reach Princess Saadong.
8. Give the Bunga Melur to Princess Saadong to complete the adventure.

The quizzes share the player's lives. Retrying after a failed quiz or coding challenge costs one life. A run begins with three lives.

## Start Adventure and saved progress

**Start Adventure** restarts the story route from home, resets run checkpoints and travel unlocks, and restores three lives. It preserves accumulated coins, XP, inventory, and earned badges. Account progress is saved to Supabase, with an account-specific device copy used to protect progress during connection failures.

## Supabase setup

The game uses the project URL and publishable (anon) key in `src/supabase.js` for sign-up, sign-in, and account progress.

1. Create or open the Supabase project.
2. Run `supabase-schema.sql` in the Supabase SQL Editor to create the progress tables and row-level security policies.
3. Ensure the Project URL and publishable key in `src/supabase.js` match the dashboard values. Never put a service-role key in browser code.
4. In **Authentication → Sign In / Providers → Email**, choose whether to require email confirmation. Turn off **Confirm email** if new accounts should be accepted without email verification.

The browser loads the Supabase JavaScript SDK from a CDN, so account sign-in requires an internet connection. If the SDK or network is unavailable, the account page displays a connection message and the game remains locked until the player can sign in.

## Optional audio compression

Long tracks are streamed so they do not occupy large decoded audio buffers. To reduce their download size too, create compressed copies manually and update the matching path in `src/audio.js`. Keep your source recordings as backups; these commands do not run automatically.

Convert a track to mono, 32 kHz, 64 kbps MP3:

```sh
ffmpeg -i "input.mp3" -ac 1 -ar 32000 -b:a 64k "output.mp3"
```

For a loop no longer than 90 seconds, also trim the output:

```sh
ffmpeg -i "input.mp3" -t 90 -ac 1 -ar 32000 -b:a 64k "output-loop.mp3"
```

## Project structure

- `index.html` – page shell and Phaser entry point.
- `phaser.js` – Phaser runtime.
- `src/main.js` – Phaser game setup.
- `src/scenes/Start.js` – menus, story scenes, maps, dialogue, and navigation.
- `src/scenes/quiz1.js` and `src/scenes/quiz2.js` – quiz question sets and scoring.
- `src/scenes/coding_challenge.js` – timed pointer coding tasks.
- `src/scenes/Profile.js` – progress, guide, and profile screens.
- `src/scenes/achievement.js` – completion screen and milestone badges.
- `assets/` – backgrounds, character art, items, badges, and audio.

When editing import paths, match file-name capitalization exactly. Vercel's Linux servers distinguish names such as `Quiz1.js` and `quiz1.js`.
