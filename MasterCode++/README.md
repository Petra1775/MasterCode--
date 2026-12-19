# CodeMaster++

CodeMaster++ is a browser-based Phaser adventure for learning modular programming and C++ functions. Explore Kota Jelasin and Ayutthaya, complete quizzes, collect story items, and rescue Princess Saadong.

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
- **L:** open the Fastest Finishers leaderboard.
- **Esc:** return to the main menu.

## Adventure flow

1. Start at home, leave through the hallway, and follow the Hulubalang to meet Raja Abdullah.
2. Visit Pak Yong and answer all 10 function questions correctly to earn 100 coins and XP.
3. Visit Tok Wak’s Garden and answer all 5 questions correctly to obtain Bunga Melur and earn 75 coins.
4. Buy a Kijang at the village shop for 135 coins.
5. Buy a boat ticket for 15 coins at Kota Jelasin Harbor and travel to Ayutthaya.
6. Go through Ayutthaya Harbor and the Siam Palace. Offer the Kijang to King Narai as tribute.
7. Complete the function coding challenge to defeat King Narai, then collect the Cucuk Sanggul and reach Princess Saadong.
8. Give the Bunga Melur to Princess Saadong to complete the adventure.

The quizzes share the player's lives. Retrying after a failed quiz or coding challenge costs one life. A run begins with three lives.

Each quiz question offers a hint for 5 coins. A hint can be bought once per question and viewed again for free. The 50-coin gift from Raja Abdullah and quiz rewards leave 75 coins after the Kijang and boat ticket are paid, enough for all 15 question hints.

## Delete account setup

Run `supabase/delete_account.sql` in the Supabase SQL Editor. The function deletes the signed-in account; the game progress, quiz attempts and leaderboard rows use cascading user references. The game asks for confirmation before calling the function.

## Course context

The learning content covers modular programming, types of functions, built-in and library functions, writing user-defined functions, parameters passed by value, variable scope, and common mistakes.

## Start Adventure and saved progress

**Start Adventure** restarts the story route from home, resets run checkpoints and travel unlocks, and restores three lives. It preserves accumulated coins, XP, inventory, and earned badges. Account progress is saved to Supabase, with an account-specific device copy used to protect progress during connection failures.

## Supabase setup

The game uses the project URL and publishable (anon) key in `src/supabase.js` for sign-up, sign-in, and account progress.

1. Create or open the Supabase project.
2. Run `supabase-schema.sql` in the Supabase SQL Editor to create the progress tables and row-level security policies.
3. Ensure the Project URL and publishable key in `src/supabase.js` match the dashboard values. Never put a service-role key in browser code.
4. In **Authentication → Sign In / Providers → Email**, choose whether to require email confirmation. Turn off **Confirm email** if new accounts should be accepted without email verification.

The browser loads the Supabase JavaScript SDK from a CDN, so account sign-in requires an internet connection. If the SDK or network is unavailable, the account page displays a connection message and the game remains locked until the player can sign in.

### Fastest Finishers leaderboard

The leaderboard lists only `game_runs` records with status `finished`. In the Supabase Dashboard, open **SQL Editor → New query**, paste the contents of `supabase/leaderboard.sql`, and click **Run**. If setting up the whole project from scratch, run `supabase-schema.sql` instead; it includes the leaderboard SQL after the account-progress schema. The browser can read a player's own results and call the approved functions, but it has no direct permission to insert, update, or delete run records.

## Leaderboard setup

1. In the Supabase Dashboard, open **SQL Editor → New query**.
2. Open `supabase/leaderboard.sql`, copy the whole file into the SQL Editor, and click **Run**. The script is safe to re-run and asks PostgREST to reload its schema cache at the end.
3. Verify that all six RPC functions exist by running this query in the SQL Editor. It should return `finish_run`, `get_leaderboard`, `get_my_rank`, `get_top3`, `run_heartbeat`, and `start_run` with their argument names:

   ```sql
   select p.proname as function_name,
          pg_get_function_identity_arguments(p.oid) as arguments
   from pg_proc as p
   join pg_namespace as n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.proname in ('get_leaderboard', 'get_my_rank', 'get_top3', 'start_run', 'run_heartbeat', 'finish_run')
   order by p.proname;
   ```

4. Open the game while signed in. Add `?debug=1` to the page URL to see leaderboard RPC names, row counts, and full error details in the browser console. The home preview uses neutral placeholders when it cannot load data; the full leaderboard overlay contains the Retry control.

The in-game home preview requests the same `get_leaderboard` RPC as the full leaderboard, with `p_limit = 3` and `p_period = 'all'`. It shows a cached top three while refreshing, then keeps that last good result if the network is unavailable. The home preview has no Retry button; use **See more** to open the full board and retry there.

The Welcome page calls only `get_top3()` anonymously, so it can display the three fastest finishers without exposing the full table. To mask leaderboard names, open `get_top3()` in `supabase/leaderboard.sql` (and the matching function in `supabase-schema.sql`), change `v_mask_names boolean := false` to `true`, then run the updated function definition in the SQL Editor. Masking returns the first three characters (or first character for short names) followed by `***`.

Signed-in players can open the full board from the Home screen, Progress, or by pressing **L**. The board offers all-time and last-seven-days results. Runs are timed by server heartbeats while the game is visible and online; a result is accepted after at least three active minutes. To include legacy accounts whose saved progress already has `gameComplete: true`, open [`supabase/backfill_runs.sql`](supabase/backfill_runs.sql) in the SQL Editor. Review and run its SELECT preview first, then run the INSERT query. It reads `gameComplete`, `startedAt`, `completedAt`, `username`, `xp`, `coins`, and `hearts` from `game_progress.progress`, and skips anyone who already has a finished run. Backfilled time is estimated from the saved start and completion timestamps, so it may include time when the player was inactive. The `finish_run` minimum is set in one place as `v_min_seconds := 180`; change it to `20` only for testing, then run the updated function definition in the SQL Editor.

The Congratulations screen shows the official time, rank, and whether the time is a new personal best. If a submission fails, use **Retry** or reopen the leaderboard; the game keeps the result pending in the account progress until it can retry.

## Password reset setup

1. In the Supabase Dashboard, open **Authentication → URL Configuration**.
2. Set **Site URL** to `https://mastercode-seven.vercel.app/`.
3. Under **Redirect URLs**, allow `https://mastercode-seven.vercel.app/**`, `http://127.0.0.1:5500/**`, and `http://localhost:5500/**`. Add another local port only if your development server uses a different one.
4. Open **Authentication → Email Templates → Reset Password** and confirm the email contains the Supabase confirmation URL (`{{ .ConfirmationURL }}`) so the link returns to the game. Save any template changes.
5. Supabase's default email sending rate limit is low. Use the visible resend countdown, wait a few minutes after a rate-limit message, and check Spam/Junk as well as Inbox.

Manual recovery check: request a reset from **Log in → Forgot password?**, open the email link in the same browser, enter and confirm a new password, then log in with that password. Also test an expired or already-used link; it should offer a route back to Forgot password.

## Phone, tablet, and laptop checks

Use Chrome DevTools device mode and test these viewports at 100% and 150% browser zoom. Confirm there is no horizontal page scrolling, clipped control, or overlapping text on the touched screens (quiz, coding challenge, hint popups, auth, home leaderboard, Game Over, and completion):

- iPhone SE landscape: 667×375; iPhone 14/15 landscape: 844×390 and portrait: 390×844.
- Android portrait: 360×800; landscape: 800×360.
- iPad landscape: 1024×768; portrait: 768×1024 and 820×1180; split view: 320–700 px wide.
- Laptop: 1366×768 and 1920×1080.
- On a phone, open the coding editor and focus it with the software keyboard visible; confirm the caret and Check Code/Hint controls remain reachable. Check D-pad/interact buttons by touch and confirm the rotate hint is dismissible in portrait.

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
- `src/economy.js` – quiz hint prices, rewards, and the coin-safety check.
- `src/scenes/coding_challenge.js` – function coding tasks.
- `src/scenes/Profile.js` – progress, guide, and profile screens.
- `src/scenes/achievement.js` – completion screen and milestone badges.
- `assets/` – backgrounds, character art, items, badges, and audio.

When editing import paths, match file-name capitalization exactly. Vercel's Linux servers distinguish names such as `Quiz1.js` and `quiz1.js`.
