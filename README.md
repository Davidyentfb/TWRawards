# TWR — The Waiting Room Award Show

Live: https://davidyentfb.github.io/TWRawards/ · Show **December 31, 2026** · Voting closes **Dec 27, 2026 11:59 PM ET**

## Admins (by Instagram name, not Clubhouse)
@chucktallstar, @courtney._michelle._, @redbone_beauty143, @goddesslynn_, @lannie_love00,
@melanie_weitz, @nilescambridge, @ocshotit, @choppskeeno, @smurfydagrxxt,
@thewaitingroomqrew, @officialtrustfundbaby (Chief)

Admin unlock = exact IG handle + shared admin PIN (from Chief, same for all admins).
Only admins make/remove categories and nominees. Public nominates + votes.

## Sections
- 🏆 Main Awards and 🌟 Superlatives (separate section; category `group` = `main` | `superlatives`)
- Seeded superlatives (admin-editable/removable): Best Laugh, Most Likely to Keep the Room Lit, Most Likely to Go Viral, Best Vibe
- Admin adds categories to either section (Admin → section picker); nominate/vote/results/trophy work the same in both

## Admin Results Dashboard
Unlock Admin → 📊 View Admin Results: totals (categories/nominees/votes/voters),
per-category ranked nominees with Clubhouse links, nominated-by, why, vote counts + %,
👑 leader, remove nominee/category, Export JSON/CSV, Copy Results Summary, Import JSON.

## Shared backend (all admins see the same submissions)
Cloudflare Worker + KV (free tier) in `backend/`:
- Worker `twr-awards` → https://twr-awards.services-628.workers.dev
- KV namespace `TWR_AWARDS`, binding `TWR`, single key `state:v1`
- `GET /state` public · `POST /nominate` · `POST /vote` (one per category, revote moves)
- `POST /admin/verify|category|remove-category|remove-candidate|import` (IG + PIN secret `ADMIN_PIN`)
- Site polls shared state every 15s; status line shows 🟢 shared live / 🟡 offline fallback

Deploy: `python3 backend/deploy.py` (uses Muse Cloudflare connector credential;
ADMIN_PIN from `~/.nami-secrets/twr-admin-pin.txt`, never committed).
If the API token is rejected, deploy in Cloudflare dashboard (services@djbey.com):
Workers → Create `twr-awards` → paste `backend/src/worker.js` → bind KV `TWR`
(create namespace `TWR_AWARDS`) → add secret `ADMIN_PIN` → Deploy.

Caveat: typed IG handle is not Instagram-login verified; PIN is the real gate. KV is
eventually consistent / last-write-wins on simultaneous writes — fine at this scale.

Muse artifact version: `twr-waiting-room-award-show` (shared ballot in Muse).
