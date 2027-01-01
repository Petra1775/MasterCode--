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

Run the pure game-logic checks after changing story gates, rewards, purchases, resets, or migrations:

```sh
node tools/logic-check.mjs
```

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
- **L:** open the leaderboard.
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

Each quiz question offers a hint for 5 coins. A hint can be bought once per question and viewed again for free. Coding challenge hint levels cost 10 coins each; each level can be bought once and then viewed again for free. If coins are short, use the coin mini game. The existing free answer reveal after the permitted wrong attempts remains available.

## Economy and rewards

| Action | Coins | Other reward / rule |
| --- | ---: | --- |
| Raja Abdullah's gift | +50 | Once per run |
| Pass Pak Yong's quiz | +100 | +100 XP; once per run |
| Pass Tok Wak's quiz | +75 | +50 XP and one Bunga Melur; once per run |
| Buy a Kijang | −135 | Required before the harbor |
| Buy a boat ticket | −15 | Required to sail to Ayutthaya |
| Quiz hint | −5 | One purchase per question; 15 hints cost 75 coins |
| Coding challenge hint level | −10 | Three levels per task; each level is a one-time purchase |
| Coin mini game | Up to +10 per round | One coin per four clicks; round lasts 20 seconds |

The gift and quiz rewards total 225 coins. The Kijang and ticket cost 150 coins, leaving 75 coins for all 15 quiz hints. Coding hints are optional and can be funded with coins earned in the mini game.

## Delete account setup

Run `supabase/delete_account.sql` in the Supabase SQL Editor. The function deletes the signed-in account; the game progress, quiz attempts and leaderboard rows use cascading user references. The game asks for confirmation before calling the function.

## Course context

The learning content covers modular programming, types of functions, built-in and library functions, writing user-defined functions, parameters passed by value, variable scope, and common mistakes.

The Pak Yong quiz badge is named **Functions High Skill**. Existing saves that use the older badge label are migrated to this name once while keeping the existing `pakYong` badge key.

## Start Adventure and saved progress

**Start Adventure** resets the active story run, coins, XP, items, hints, and earned badges, then restores three lives. It does not delete finished leaderboard entries. Account progress is saved to Supabase, with an account-specific device copy used to protect progress during connection failures.

## Supabase setup

The game uses the project URL and publishable (anon) key in `src/supabase.js` for sign-up, sign-in, and account progress.

Email addresses are not case sensitive, passwords are.

1. Create or open the Supabase project.
2. Run `supabase-schema.sql` in the Supabase SQL Editor to create the progress tables and row-level security policies.
3. Ensure the Project URL and publishable key in `src/supabase.js` match the dashboard values. Never put a service-role key in browser code.
4. In **Authentication → Sign In / Providers → Email**, choose whether to require email confirmation. Turn off **Confirm email** if new accounts should be accepted without email verification.

The browser loads the Supabase JavaScript SDK from a CDN, so account sign-in requires an internet connection. If the SDK or network is unavailable, the account page displays a connection message and the game remains locked until the player can sign in.

### Leaderboard

The leaderboard lists each player's best `game_runs` row with status `finished`. The browser can read a player's own results and call the approved functions, but it has no direct permission to insert, update, or delete run records.

## Leaderboard setup

1. In the Supabase Dashboard, open **SQL Editor → New query**.
2. Open `supabase/leaderboard_v2.sql`, copy the whole file into the SQL Editor, and click **Run**. The script is safe to re-run, preserves finished run history, caps displayed rows at 20, returns each player's best finished time, and asks PostgREST to reload its schema cache at the end.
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

4. Open the game while signed in. Add `?debug=1` to the page URL to see leaderboard RPC names, row counts, and full error details in the browser console. The home screen shows a static Leaderboard card and makes no leaderboard request. Open it to view current results.

The home Leaderboard card does not fetch or cache player data. Select **Open Leaderboard** to open the full board, which loads current results and provides its own Retry control.

The Welcome page calls only `get_top3()` anonymously, so it can display the three fastest completed runs without exposing the full table. `get_top3()` in `supabase/leaderboard_v2.sql` returns display names; only those names and completion times are shown publicly.

Signed-in players can open the full board from the Home screen, Progress, or by pressing **L**. The board offers all-time and Malaysia calendar-week results (Monday 00:00 through the following Monday 00:00). Runs are timed by server heartbeats while the game is visible and online; a result is accepted after at least three active minutes. To include legacy accounts whose saved progress already has `gameComplete: true`, open [`supabase/backfill_runs.sql`](supabase/backfill_runs.sql) in the SQL Editor. Review and run its SELECT preview first, then run the INSERT query. It reads `gameComplete`, `startedAt`, `completedAt`, `username`, `xp`, `coins`, and `hearts` from `game_progress.progress`, and skips anyone who already has a finished run. Backfilled time is estimated from the saved start and completion timestamps, so it may include time when the player was inactive. The `finish_run` minimum is set in one place as `v_min_seconds := 180`; change it to `20` only for testing, then run the updated function definition in the SQL Editor.

The Congratulations screen shows the official time, rank, and whether the time is a new personal best. If a submission fails, use **Retry** or reopen the leaderboard; the game keeps the result pending in the account progress until it can retry.

## Public player progress on the Welcome page

The Welcome page's **Players in Kota Jelasin** list calls `public.public_player_progress(page_no)` and shows up to 20 accounts per page. It returns only a safe username, the first incomplete mission step, and the step number. Names that look like email addresses are replaced with **Player**. It does not expose account IDs or private account fields.

To install or update it, open `supabase/public_player_progress.sql` in the Supabase SQL Editor and run the whole file as the project owner. The function is read-only and executable by `anon` and `authenticated`; it does not change existing table policies or data. The page uses the public Supabase key to call the function and renders the returned fields as text.

## Password reset setup

1. In the Supabase Dashboard, open **Authentication → URL Configuration**.
2. Set **Site URL** to `https://mastercode-seven.vercel.app/`.
3. Under **Redirect URLs**, allow `https://mastercode-seven.vercel.app/**`, `http://127.0.0.1:5500/**`, and `http://localhost:5500/**`. Add another local port only if your development server uses a different one.
4. Open **Authentication → Email Templates → Reset Password** and confirm the email contains the Supabase confirmation URL (`{{ .ConfirmationURL }}`) so the link returns to the game. Save any template changes.
5. Supabase's default email sending rate limit is low. Use the visible resend countdown, wait a few minutes after a rate-limit message, and check Spam/Junk as well as Inbox.

Manual recovery check: request a reset from **Log in → Forgot password?**, open the email link in the same browser, enter and confirm a new password, then log in with that password. Also test an expired or already-used link; it should offer a route back to Forgot password.

## Phone, tablet, and laptop checks

Use Chrome DevTools device mode and test these viewports at 100% and 150% browser zoom. The phone rotation keeps a plain 2D `rotate(90deg)` transform and does not promote the stage with `will-change` or `translateZ`, avoiding an extra transformed text layer. Test home layout at rotated 780x360 and 740x300, landscape 667x375, 844x390, 1280x720, and 1920x1080.  Confirm there is no horizontal page scrolling, clipped control, or overlapping text on the touched screens (quiz, coding challenge, hint popups, auth, home Leaderboard card, Game Over, and completion):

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

## Build version and CSS checks

Before every commit or deployment, run `node tools/stamp-version.mjs`. It writes a UTC timestamp build ID into stylesheet and script URLs in `index.html`, then updates `CODEMASTER_BUILD_ID`. The game logs that build ID at startup. Use `?debug=1&ui=1` to see it with the live overlay container dimensions and density.

Run `node tools/check-css-classes.mjs` to verify that classes used in the HTML and JavaScript have stylesheet rules and that the overlay stylesheet contains no viewport units.

## Responsive test matrix

Check in Chrome DevTools device mode and on real devices. Confirm there is no clipped text or horizontal overflow, all quiz options and coding controls remain reachable, and panels stay inside the game container. Repeat in and out of fullscreen where supported.

- Android tablet: 1280×800 and 1440×900.
- Android phone landscape with browser toolbar visible: about 780×330 and 640×300.
- iPhone landscape with Safari bars visible: about 740×300 and 667×250, then repeat with bars hidden; also test iPhone portrait at 390×844.
- iPad: 1024×768, 768×1024, 820×1180, and split view at 320–700 px wide.
- Laptop: 1366×768 and 1920×1080 at 100% and 150% browser zoom.
- On phone, open the coding editor with the software keyboard visible and verify the editor can scroll in both directions without hiding the challenge actions.
- Deploy a new build, then open a previously visited device/browser. Confirm the logged build ID changes and the newest CSS and JavaScript load without a manual cache clear.

### Forced landscape rotation checks

On a phone in portrait, the game stage rotates clockwise while the Welcome, account, recovery, and loading pages stay upright. The stage returns to its normal layout when the phone is turned sideways. In the game Profile screen, **Display → Rotate screen when the phone is upright** controls Auto/Off. For local testing, `?rotate=on` forces the portrait-stage layout and `?rotate=off` disables it. `?debug=1&rotate=on` outlines the canvas and shows the mapped game coordinates under the pointer.

- iPhone Safari portrait (390×844), then landscape (844×390); repeat in a Home Screen app.
- Android Chrome portrait (360×800), then landscape (800×360); enter fullscreen and verify the native landscape lock when available.
- Small phone / iPhone SE (667×375 and 375×667); confirm the game remains usable and the one-time tip can be dismissed.
- Rotate the phone while a quiz, coding challenge, leaderboard, or another panel is open; the screen and scroll position should survive without reopening the panel.
- In debug rotation mode, tap all four corners of the visible canvas and several positions in between; the reported game coordinates should follow the finger and stay within 0–1280 × 0–720.
- Focus the C++ editor in portrait mode; type, insert a Tab, and use Done/Cancel in the upright typing sheet. Confirm the checklist follows edits. Profile text fields should use the same sheet.
- iPad portrait and landscape (768×1024, 1024×768, 820×1180) and iPad split view (320–700 px): the stage must not rotate.
- Android tablet portrait and landscape: the stage must not rotate.
- Laptop at 1366×768 and 1920×1080: the stage must not rotate. Use `?rotate=on` separately to exercise the forced layout.
- Set rotation to Off, reload in portrait, and confirm the normal unrotated layout; sign out and confirm the Welcome page remains upright.
- Check notch and home-indicator safe areas, fullscreen enter/exit, browser bars, and no page scrolling or clipped controls on the phone cases above.
