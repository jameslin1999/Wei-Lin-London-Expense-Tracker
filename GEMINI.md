# London Ledger — Project Rules & Architecture

> **Language:** Respond in **Traditional Chinese (繁體中文)** unless asked otherwise.
> **Scope:** Apple-minimalist iPhone PWA (GitHub Pages) backed by a dual-ledger Google Apps Script Web App writing to two separate Google Sheets (`Personal` and `Shared`).

## 1. Repository & Hosting

- **GitHub Repo:** `https://github.com/jameslin1999/Wei-Lin-London-Expense-Tracker-.git`
- **Live Site (GitHub Pages):** `https://jameslin1999.github.io/Wei-Lin-London-Expense-Tracker-/`
- **Tracked frontend files (root, zero-build static):**
  - `index.html` — Single-file SPA (HTML + CSS + pure JS + inline SVG charts)
  - `manifest.json` — iOS / PWA manifest (`standalone`, `#F5F5F7` theme)
  - `sw.js` — Service Worker (offline cache-first for static assets; never cache `script.google.com` API calls)
- **Gitignored local-only files (NEVER commit):**
  - `backend-private/Code.js` (or `Code.gs` / `Code.js`) — Google Apps Script reference copy
  - `LOCAL_HANDOFF.private.md` — Private London budget baseline, schedule, and live operational notes (read locally when present)

## 2. Hard Invariants (Must Preserve on Every Edit)

1. **Zero-build static PWA:** Do NOT introduce React/Vite/npm build steps or external CDN dependencies unless explicitly approved. Charts must remain **pure inline SVG** so they render offline on the London Underground.
2. **Preserve `localStorage` key `'london_ledger_v1'`:** Never rename or wipe this key without writing a non-destructive migration, because it stores the user's Apps Script URL, API token, exchange rate, budgets, and offline queue.
3. **Always bump `CACHE_NAME` in `sw.js`:** Whenever `index.html` or `manifest.json` changes, increment `CACHE_NAME` (e.g., `'london-ledger-v1'` -> `'london-ledger-v2'`). Otherwise iPhone standalone PWA stays stuck on the old cached UI.
4. **Prevent double-counting & offline duplicates:**
   - Every transaction carries a unique `id` (`TX-...` / `STX-...` / `SETTLE-...`). Backend `batch_sync` deduplicates by `交易ID`.
   - Transfers, credit-card bill payments, and refundable deposits use `交易性質` = `轉帳(不計入)`, `結清轉帳(不計入)`, or `押金/儲蓄(不計入)` and are excluded from spending KPIs.
5. **Security boundary:** NEVER commit `Code.js`, `Code.gs`, `.clasp.json`, real `API_TOKEN`, Google Sheet IDs, `/exec` URLs, or personal financial exports to Git. Run `git status` and review `git diff` before any push. If the user asks to clean up the default placeholder `'london2027_secret'` in `index.html`, clear it to `''`.

## 3. UI / UX Design System (Apple Minimalist)

- **Palette & surfaces:** Background `#F5F5F7`, card `#FFFFFF`, secondary `#F2F2F7`, primary text `#1C1C1E`, secondary `#6E6E73`, muted `#8E8E93`, hairline `rgba(0,0,0,0.06)`, semantic colors `#007AFF` (blue), `#34C759` (green), `#FF3B30` (red), `#FF9500` (amber).
- **Typography:** `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "PingFang TC", sans-serif`. Always apply `font-variant-numeric: tabular-nums` (`.num`) on amounts.
- **Mobile layout:** Max width `480px`, `100dvh`, respect `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)` for iPhone notch/home bar.
- **Navigation chrome:**
  - Top sticky frosted bar: Global scope toggle **`個人 Personal` | `共用 Shared`**, sync status pill (`已同步` / `待同步 (N)` / `離線` / `本機測試`), and settings button `⚙️`.
  - Bottom floating frosted glass tab bar with **3 main tabs**: **`記帳 Add`** | **`統計 Insights`** | **`錢包 Wallet`**.
- **Design aesthetic:** Calm, clean, generous whitespace, low visual clutter, Dime-inspired big-number keypad & cards—no ads, no loud gradients (except dark carbon settlement banner in Shared mode).

## 4. Functional Specs & Tab Parity

### Tab 1: 記帳 Add (`#view-add`)
- Segmented toggle: `支出` / `收入` / `轉帳`.
- Big amount display + currency toggle button: `£ GBP` (default, rate `1.00`) <-> `NT$ TWD` (expands editable TWD->GBP rate bar & live GBP preview; persists rate).
- **Meta pills row (3 columns):** Date picker | Category picker (`+ 新增分類` modal with custom name, emoji, type, monthly/weekly budget synced to Sheets) | **Wallet picker** (linked to Tab 3 accounts; in Shared mode adds `共同帳戶` and `對方墊付`).
- **Shared mode split panel (`拆帳代墊` vs `共同帳戶` — never hardcode):**
  - `拆帳代墊`: Choose `Paid by` (`翔崽子` / `阿綾` / `共同帳戶`) and `Split` presets (`50/50`, `翔 100%`, `綾 100%`, or custom slider).
  - `共同帳戶`: Hides split ratio row and logs pure shared spend/budget. Switchable anytime in `⚙️` settings.

### Tab 2: 統計 Insights (`#view-stats`)
- Period toggle: `每週` | `每月` | `每年`.
- Shared mode settlement banner: `Net Balances` + `Debt Relations` + `一鍵結清` button (creates `結清轉帳`).
- **Live Monthly Financial Forecast Card:** Editable monthly income input (`個人` or `共用` baseline) + real-time recalculation as category budgets are edited:
  - `每月預估結餘` / `每月預估超支`
  - `每月預估儲蓄率 (%)`
  - `每月預估儲蓄金額 (£)`
  - `本期日均支出 (£/day)`
- **Infographic Charts (inline SVG):** Half-arc total budget gauge + toggleable Donut Chart (`圓餅圖`) / Bar Trend Chart (`長條趨勢` with average dashed line).
- **Editable Category Budget Grid:** Direct numeric inputs per category (`週上限 £` in week view / `月上限 £` in month/year view), cross-converting monthly <-> weekly, with `同步預算` button pushing updates to Google Sheets.
- Transaction list grouped by date with delete support (syncs `delete_tx` to backend).

### Tab 3: 錢包 Wallet (`#view-wallet` — Lightweight Practical)
- Net Assets hero (GBP converted) with privacy hide toggle `👁️` + `可用資金` / `當期卡費` KPI boxes.
- Grouped lists: `銀行與現金` and `信用卡`.
- Actions: `⇄ 轉帳 / 繳卡費` (jumps to Tab 1 Transfer mode) and `＋ 新增帳戶` (syncs to Sheets `帳戶錢包`).

## 5. Default 9 Categories (1:1 Parity with Both Google Sheets)

| # | 分類名稱 | Emoji | 支出類型 |
|---|---|---|---|
| 1 | `房租` | 🏠 | 固定支出 |
| 2 | `手機門號方案` | 📱 | 固定支出 |
| 3 | `超市食材採買` | 🛒 | 變動支出 |
| 4 | `外食` | 🍽️ | 變動支出 |
| 5 | `飲料` | ☕ | 變動支出 |
| 6 | `交通` | 🚇 | 變動支出 |
| 7 | `居家` | 🛋️ | 變動支出 |
| 8 | `社交與娛樂` | 🎬 | 變動支出 |
| 9 | `其他雜支` | 📦 | 變動支出 |

*Custom categories added via `+ 新增分類` append dynamically to `分類與預算設定` rows 11–30 and flow into `每月預算與結算` (pre-allocated for 25 dynamic categories).*

## 6. Dual-Ledger Google Sheets Schema & API Contract

Both Sheets are routed by a **single** Google Apps Script Web App (`mode: "personal" | "shared"`), using dynamic header matching (`findHeader_()`).

### Personal Sheet (`每週與每月生活支出結算與預算表`)
- `支出明細`: `日期, 週次, 月份, 支出類型, 分類, 項目名稱, 幣別, 原幣金額, 換算英鎊匯率, 折合英鎊金額, 付款方式, 備註, 交易性質, 資料來源, 交易ID, 收支類型`
- `分類與預算設定`: `分類名稱, Emoji, 支出類型, 每月預算 (GBP), 每週預算 (GBP), 啟用狀態`
- `帳戶錢包`: `帳戶名稱, 帳戶類型, 幣別, 初始餘額, 目前餘額/當期卡費, 最後更新日, 備註`
- Other tabs: `每月預算與結算` (with Donut charts & dynamic category links), `每週結算` (weeks 1–12), `結算匯報紀錄`, `Daak原始匯入` (legacy backup)

### Shared Sheet (`倫敦雙人共用生活支出與預算表`)
- `共用支出明細`: `日期, 週次, 月份, 收支類型, 支出類型, 分類, 項目名稱, 幣別, 原幣金額, 換算英鎊匯率, 折合英鎊金額, 付款人, 記帳模式, 翔崽子分攤比例%, 阿綾分攤比例%, 翔崽子應付(GBP), 阿綾應付(GBP), 付款帳戶, 交易性質, 備註, 交易ID`
- `分類與預算設定`: `分類名稱, Emoji, 支出類型, 每月共用預算 (GBP), 每週共用預算 (GBP), 啟用狀態`
- `分帳結算總覽`: Net Balances, Debt Relations, and joint-account rollup
- Other tabs: `每月預算與結算` (with bar + Donut charts), `每週結算`, `結算匯報紀錄`

### Apps Script API Contract
- `GET ?action=sync&token=...` -> `{ ok, timestamp, personal: { categories, wallets, transactions }, shared: { categories, transactions } }`
- `POST` (`Content-Type: text/plain;charset=utf-8` to avoid CORS preflight):
  - `action: 'batch_sync'` with `operations: [...]` (offline queue flush)
  - Individual op actions: `add_tx`, `delete_tx`, `add_category`, `update_budgets`, `add_wallet`

## 7. Known Technical Debt / Good Future Improvements

- Note: In `index.html`, check `saveAllBudgetsToCloud` / `updateCatBudget` and confirm personal income input optionally syncs if desired.
- Check `computeWalletBalances()` multi-currency edge cases when paying a TWD card in GBP or transferring between GBP bank and TWD card.
- Check `date` timezone handling in `todayStr()` (currently uses `toISOString().slice(0, 10)` which is UTC; safe for London winter GMT, off by 1 hr in BST or 8 hrs in Taiwan morning — consider local date formatting).
- Remove `'london2027_secret'` default placeholder in `DEFAULT_STATE.settings.token` / input placeholder after confirming with user.
- Note: iOS Safari tab storage and Home Screen PWA storage are isolated—remind user when testing.
