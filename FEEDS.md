# Current activity

[GitHub Actions settings](https://github.com/pranayesse/home/settings/secrets/actions) hold the credentials. Never put tokens in JavaScript, a public URL, or a commit. Configure each source independently.

The Pages workflow creates `current.json` during deployment on main and every 15 minutes, at minutes 07, 22, 37 and 52 UTC. Scheduled runs can be delayed. Open tabs check on return and every 15 minutes while visible. Refresh retrieves the latest published snapshot. The check time is relative to the latest build. Relative times refresh each minute while visible.

Only the latest snapshot is served. GitHub can retain deployment artifacts and caches. Anything published can be copied. No feed history is committed. Current status expires after 30 minutes. An older Steam observation is labeled with its age. The rolling GitHub count expires after 24 hours.

## Sources

- GitHub shows the public contribution total and three latest commits across the default branches of up to eight recently pushed public, non-fork repositories owned by pranayesse. Commits may include collaborators. Only repository, subject, SHA and committer date are included. The workflow uses its built-in read token.
- Steam uses the public Pranayesse profile for current game, presence and last played date when available. Last online is separate from last played. For hour-level game times, add the optional [Steam Web API key](https://steamcommunity.com/dev/apikey) as the Actions secret `STEAM_WEB_API_KEY`. Only the most recently played title and timestamp come from the library API. Up to three public recent games include app IDs, hours and achievement counts from the profile.
- Exophase supplies combined public games, hours, trophies and achievements, and completed game totals for pranaymokida. If a provider is unavailable its section is omitted.
- Export your library from [Goodreads](https://www.goodreads.com/review/import). In [Hardcover](https://hardcover.app/), open settings, choose the Goodreads importer, and upload the CSV privately. Review shelf visibility and currently reading titles before connecting. Save a [Hardcover API token](https://hardcover.app/account/api) as the Actions secret `HARDCOVER_TOKEN`. The query requests one public, currently reading title. Verify the result after the first run.
- Create a [Trakt application](https://trakt.tv/oauth/applications) and set its client ID as the secret `TRAKT_CLIENT_ID`. Add the public username as the Actions **variable** `TRAKT_USER`. Connect your player to Trakt using its supported scrobbling integration. The site reads the current movie only. iCheckMovies history is not imported.
- For walking, create a dedicated HTTPS endpoint on your API. Set its URL as `WALK_GOAL_URL` and its optional bearer token as `WALK_GOAL_TOKEN`, both Actions secrets. Return JSON containing only `date` (YYYY-MM-DD in Asia/Kolkata) and `reached` (boolean). Calculate the goal privately. Do not send steps, GPS or health data. Pages gets only the boolean. Remove the URL and redeploy to turn it off.

After changing settings run [Deploy static content to Pages](https://github.com/pranayesse/home/actions/workflows/static.yml) on main. Check the published current.json. If an integration fails, only the source name is logged. No credentials are required for local tests with `node --test tests/portfolio.test.mjs`. To build a local snapshot run `node scripts/current.mjs` from the repository root with Node 24.
