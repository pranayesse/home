# Recon Logger

Collects visitor recon data (IP, approx. location, browser/OS, referrer, page)
from the site's hero "recon" widget into a Google Sheet you own.

The site is static (GitHub Pages), so there is no server to log to. The browser
POSTs the data to a Google Apps Script web app, which appends a row to a Sheet.

This checkout has a Google Apps Script endpoint configured in `js/main.js`.
Use the instructions below to connect a different Sheet.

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
6. Open `js/main.js`, find `RECON_LOG_ENDPOINT`, and paste your URL:
   ```js
   const RECON_LOG_ENDPOINT = 'https://script.google.com/macros/s/XXXX/exec';
   ```
7. Commit & push. Logging is now live; rows append to the `recon` tab.

### Verify
- Visit the `/exec` URL directly → you should see
  `{"ok":true,"service":"recon-logger",...}`.
- Load your site once, then check the Sheet for a new row.

---

## Portfolio reporting

Use the **event** column to filter the recon tab before building pivot tables.
The supplied Apps Script adds columns automatically. Legacy rows have no event.

- **portfolio_view** counts homepage loads. Count rows by source, device,
  weekday_utc (Sunday = 0), hour_utc or traffic_hint. Unclassified traffic
  can include bots. Clients without JavaScript are invisible.
- **recon** runs once per tab session when session storage works. Count by
  country and city for approximate geographic trends. VPNs and mobile
  providers can skew results. These counts differ from page views.
- **portfolio_engagement** contains increments sent on hide or exit.
  Sum each view_ and click_ column. A section counts once per load when
  half the smaller of its height or the viewport height is visible.
  Use id="certifications" for a future section and data-resume on a future
  résumé link. Clicks cannot confirm completed downloads or messages.
  Divide total active_ms by 1000 and the portfolio_view count for estimated
  active seconds per load. Time stops after 30 seconds without input and
  resumes on input or returning to the page.

No visitor ID joins these rows. Delivery is best effort. Browser privacy
signals (GPC or DNT 1), blockers, closing the page and Apps Script quotas
can affect totals. The no-cors client cannot confirm writes. Treat all
client reports as unverified. Test offline with `node --test tests/portfolio.test.mjs`
from the repository root.

## Privacy / legal

IP addresses are **personal data** under GDPR and similar laws. If you enable
this, keep [`/privacy.txt`](../privacy.txt) accurate and linked in the footer.
Don't log more than you need, and consider pruning the Sheet periodically.
To disable logging entirely, set `RECON_LOG_ENDPOINT = ''` again and push.
