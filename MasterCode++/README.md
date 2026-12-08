# CodeMaster++

CodeMaster++ is a browser-based Phaser adventure for learning C++ pointers. Explore Kota Jelasin and Ayutthaya, complete quizzes, collect story items, and rescue Princess Saadong.

The responsive landing page loads before Phaser. Select **Start Playing** to start; returning visitors see **Continue Playing**. The game is designed for landscape play on phones and tablets and offers a fullscreen control where the browser supports it.

**Development of a Web-Based Game for Learning C++ Programming**

## Run locally

Serve this project folder with a local web server; browser modules do not work reliably when `index.html` is opened directly from disk.

- In VS Code, install/use **Live Server**, right-click `index.html`, and choose **Open with Live Server**.
- Keep `index.html`, `phaser.js`, `src/`, and `assets/` together in this project folder.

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
3. Buy a Kijang in the village shop for 135 coins; bring it to King Narai as an offering.
4. Visit Tok Wak and answer all 5 quiz questions correctly to receive Bunga Melur and 50 coins; give the flower to Princess Saadong.
5. Buy a boat ticket for 15 coins at Kota Jelasin Harbor and travel to Ayutthaya.
6. Go through the Ayutthaya Harbor and Siam Palace. Give King Narai the Kijang, then meet him.
7. Complete three pointer coding tasks within 30 seconds per task. At least two correct answers pass the challenge.
8. Collect the Cucuk Sanggul and find Princess Saadong to finish the adventure.

The quizzes share the player's lives. Retrying after a failed quiz or coding challenge costs one life. A run begins with three lives.

## Start Adventure and saved progress

**Start Adventure** restarts the story route from home, resets run checkpoints and travel unlocks, and restores three lives. It preserves accumulated coins, XP, inventory, and earned badges. Logged-in progress is saved to Supabase. Guest progress is temporary and may be lost when the page is closed.

## Supabase setup

The game uses the project URL and publishable (anon) key in `src/supabase.js` for sign-up, sign-in, and account progress.

1. Create or open the Supabase project.
2. Run `supabase-schema.sql` in the Supabase SQL Editor to create the progress tables and row-level security policies.
3. Ensure the Project URL and publishable key in `src/supabase.js` match the dashboard values. Never put a service-role key in browser code.
4. In **Authentication → Sign In / Providers → Email**, choose whether to require email confirmation. Turn off **Confirm email** if new accounts should be accepted without email verification.

The browser loads the Supabase JavaScript SDK from a CDN, so sign-in requires an internet connection. The Phaser game itself can still display its login screen if the SDK CDN is unavailable.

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
