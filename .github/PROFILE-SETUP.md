# Amine’s space profile

## Add the files

1. Extract the ZIP and merge its contents into the root of the `sahhoutiamine/sahhoutiamine` profile repository. Include the hidden `.github` folder. Keep unrelated files and workflows.
2. Commit the updated `README.md`, `assets/amine/` and `.github/` together. The graphics use relative paths. The portfolio banner has an empty destination until deployment.
3. Once the website is online, search for `PORTFOLIO_URL` in the README and put its full HTTPS address into the empty `href` directly below that comment. One link covers both banner sizes.

Keep the picture links together on each line. The adjacent links and the line break after each banner let the contact and navigation graphics meet without gaps.

## Refresh the contribution calendar

The first desktop and mobile calendars are included. They use the public GitHub contribution calendar captured on January 1, 2027.

Open **Actions → Update space activity → Run workflow** on the default branch to refresh on demand. The scheduled run is at 04:23 UTC daily. The workflow reads the contribution calendar from GitHub GraphQL and only stages the two `flight*.svg` files. It commits changes with the GitHub Actions bot. No personal access token or third-party graph generator is needed.

The repository must allow GitHub Actions and permit the workflow to commit to the branch. Branch protection may block the push. If the run fails, the last committed graphic stays visible. The drawing uses GitHub's contribution levels. The spacecraft turns 12 times along a continuous loop inside the grid. Each daily refresh uses the latest date to generate a different route. The spacecraft’s position is decorative and does not indicate a particular contribution.

The existing Pac-Man workflow is independent. This README does not use its output. If you want to stop its scheduled runs, disable that workflow separately.

## Statistics and previews

The statistics card uses the original Streak Stats service with a new palette. It tracks total contributions, the current streak and the longest streak. The calendar below the tech stack covers the past year, so its total will differ. GitHub may cache images.

The separate HTML and video previews show a snapshot of the statistics. They do not need to be uploaded to the repository.

## Files to customize

- `assets/amine/hero*.svg` contains Amine's introduction, portrait, LinkedIn QR code, astronaut, badge and Earth artwork.
- `assets/amine/stack*.svg` contains the 50 labeled technologies.
- `assets/amine/nav-*.svg` and `contact*.svg` contain navigation and contact artwork. The email and profile links live in the README.
- `.github/scripts/flight.mjs` draws the two calendar sizes using only Node.js built-ins.
- `.github/workflows/space-activity.yml` contains the refresh schedule and GitHub username.

## Resources

[GitHub contribution schema](https://docs.github.com/en/graphql/reference/users#contributioncalendarday) · [Scheduled workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) · [Streak Stats](https://github.com/DenverCoder1/github-readme-streak-stats)
