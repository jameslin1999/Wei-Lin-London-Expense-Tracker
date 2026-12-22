---
name: sync-apps-script
description: Review or update the Google Apps Script dual-ledger backend stored locally in backend-private/Code.js without committing secrets to GitHub. Use when adding new API actions or changing Google Sheets column mappings.
---

# Sync Apps Script Backend Workflow

1. **Keep backend strictly local:** Edit only `backend-private/Code.js` (gitignored). Never copy `Code.js`/`Code.gs` to the repo root or stage it in Git.
2. **Preserve dynamic header mapping:** Reuse `findHeader_()` and `buildRowFromMap_()` so minor spreadsheet layout shifts never break reads/writes.
3. **Preserve dedup & CORS behavior:** Keep `交易ID` deduplication in `addPersonalTx_` / `addSharedTx_` and keep `POST` using `Content-Type: text/plain;charset=utf-8` on the frontend.
4. **Check frontend/backend contract:** Any new action added to `dispatchAction_()` must match `enqueueOp()` payloads in `index.html` and keep `batch_sync` compatibility.
5. **Remind user how to deploy without changing `/exec` URL:**
   - Open Google Apps Script -> paste updated `Code.js` -> Save.
   - Click **部署 -> 管理部署作業 -> 右上鉛筆 (Edit) -> 版本選「新版本」-> 部署**.
   - Do NOT create a brand-new deployment, otherwise the `/exec` URL changes and both phones must be reconfigured.
