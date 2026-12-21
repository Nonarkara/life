# Life2.0 Studio preview

Run from a clean checkout on the Studio with its pinned Node runtime, Python, Git, npm, Playwright and a Wrangler login. The checkout lives in `/Volumes/Data/Projects/life/prototype`. Run `studio-ops/studio-verify.sh` for a local release check or `studio-ops/studio-deploy.sh` for a full check followed by a Pages preview upload. Each accepts `--repo PATH` for an isolated checkout of the same repository.

Both commands build the recorded commit in a temporary directory with a fresh install from the lockfile and run the full `npm run verify`. The preview command verifies the source and output again before uploading only to `studio-preview`. It checks the immutable deployment, runs the browser probes and checks the branch alias. A receipt with `status` equal to `PASS` records completion. GitHub runs the full gate on pull requests and main pushes.

Receipts and logs live in the adjacent `../studio-ops/state/` outside Git. The timestamped directories retain the original receipts and output hashes. Use the matching commit, build and immutable URL together. Production requires a separate owner decision and release process.

## Local services

The two login agents in `launchd/` are configured for the Studio account. Install the matching server scripts in `~/Library/Application Support/Life2 Studio Preview/`, the two plists in `~/Library/LaunchAgents/`, and bootstrap each with launchctl in the user's GUI domain. Use `launchctl print gui/$(id -u)/org.nonarkara.life.studio-preview` and the corresponding `studio-ops` label to check status. To stop a job, use `launchctl bootout` with that service target.

- The [local preview](http://127.0.0.1:42518/build.json) serves the checkout's current `out/`. Its build ID must match the candidate before using it for review.
- The [read-only status page](http://127.0.0.1:42519/api/status) reports the checkout, preview health, historical receipts and current Phase A heartbeat. A slow checkout can return unknown Git status. Check the checkout directly before release.

These jobs start at login. They require the project volume for their data. Preview publishing and these services are independent of the Phase A worker on port 42517.
