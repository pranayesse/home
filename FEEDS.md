# Current activity

[GitHub Actions settings](https://github.com/pranayesse/home/settings/secrets/actions) hold the credentials. Never put tokens in JavaScript, a public URL, or a commit. Configure each source independently.

The Pages workflow creates `current.json` during deployment on main and every 15 minutes, at minutes 07, 22, 37 and 52 UTC. Scheduled runs can be delayed. Open tabs check on return and every 15 minutes while visible. Refresh retrieves the latest published snapshot. The time shown is the snapshot check time in India.

Only the latest snapshot is served. GitHub can retain deployment artifacts and caches. Anything published can be copied. No feed history is committed. Current titles and walking status expire after 30 minutes, and the rolling GitHub count after 24 hours. No title is shown for an idle or unavailable player.

## Sources

- GitHub uses the public contribution calendar total for pranayesse. Steam uses the current game in the public Pranayesse profile XML. Both depend on the providers' public formats and visibility settings.
- Export your library from [Goodreads](https://www.goodreads.com/review/import). In [Hardcover](https://hardcover.app/), open settings, choose the Goodreads importer, and upload the CSV privately. Review shelf visibility and currently reading titles before connecting. Save a [Hardcover API token](https://hardcover.app/account/api) as the Actions secret `HARDCOVER_TOKEN`. The query requests one public, currently reading title. Verify the result after the first run.
- Create a [Trakt application](https://trakt.tv/oauth/applications) and set its client ID as the secret `TRAKT_CLIENT_ID`. Add the public username as the Actions **variable** `TRAKT_USER`. Connect your player to Trakt using its supported scrobbling integration. The site reads the current movie only. iCheckMovies history is not imported.
- For walking, create a dedicated HTTPS endpoint on your API. Set its URL as `WALK_GOAL_URL` and its optional bearer token as `WALK_GOAL_TOKEN`, both Actions secrets. Return JSON containing only `date` (YYYY-MM-DD in Asia/Kolkata) and `reached` (boolean). Calculate the goal privately. Do not send steps, GPS or health data. Pages gets only the boolean. Remove the URL and redeploy to turn it off.

After changing settings run [Deploy static content to Pages](https://github.com/pranayesse/home/actions/workflows/static.yml) on main. Check the published current.json. If an integration fails, only the source name is logged. No credentials are required for local tests with `node --test tests/portfolio.test.mjs`. To build a local snapshot run `node scripts/current.mjs` from the repository root with Node 24.
