# Homepage IP and device logging

Each homepage load can send the public IP, browser family, operating system family and device category. Apps Script adds a timestamp. Recon runs locally. GPC and DNT disable logging.

## Setup (~5 minutes, free)

1. Create a new Google Sheet (this is where logs land). Name it e.g.
   `portfolio-recon`.
2. In that Sheet: **Extensions → Apps Script**. This opens a *container-bound*
   script tied to the Sheet.
3. Delete the placeholder code, paste the contents of [`Code.gs`](./Code.gs),
   and **Save**.
4. **Deploy → New deployment**:
   - Type: **Web app**
   - Description: `recon-logger`
   - Execute as: **Me**
   - Who has access: **Anyone**  ← required so the browser can POST without login
   - Click **Deploy**, authorize when prompted.
5. Copy the **Web app URL** (ends in `/exec`).
6. Open `js/recon.js`, find `RECON_LOG_ENDPOINT`, and paste your URL:
   ```js
   const RECON_LOG_ENDPOINT = 'https://script.google.com/macros/s/XXXX/exec';
   ```
7. Commit & push. Logging is now live; rows append to the `recon` tab.

### Verify
- Visit the `/exec` URL directly → you should see
  `{"ok":true,"service":"recon-logger",...}`.
- Load your site once, then check the Sheet for a new row.

---

The endpoint is public. Treat rows as untrusted and keep the Sheet private. Existing records are unchanged. Clear RECON_LOG_ENDPOINT to stop sending records.
