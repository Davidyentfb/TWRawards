# TWR — The Waiting Room Award Show

GitHub Pages-ready static app. Show: **December 31, 2026**.

## Features
- Admin only: make categories (PIN/passcode gate; first unlock on a browser sets PIN, stored as SHA-256 hash in localStorage)
- Public: nominate + vote only
- Nominate a candidate with Clubhouse name or profile link
- Main ballot voting (one vote per category per Clubhouse name)
- Countdown clock to voting close (**Dec 27, 2026, 11:59 PM ET**); show Dec 31, 2026
- Digital TWR trophy (TWR only) with winner name engraved from vote leader; print/save
- Results/admin, export/import JSON, localStorage persistence

## Run / Deploy
Open `index.html`, or GitHub Pages: Settings → Pages → Deploy from branch `main` / root. Repo: https://github.com/Davidyentfb/twr-waiting-room-award-show
Live URL will be `https://davidyentfb.github.io/twr-waiting-room-award-show/`

## Shared voting note
Static/localStorage = each browser keeps its own ballot. Export/import JSON merges manually.
For one shared public ballot, add a backend (Supabase/Firebase/Cloudflare Worker + KV) and point
the vote/nomination calls to it — UI and data model (`categories`, `candidates`, `votes`) stay the same.

A Muse artifact version (`twr-waiting-room-award-show`) was also built separately.
