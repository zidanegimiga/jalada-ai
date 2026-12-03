# 0030. Reviewing dependencies and outgoing traffic

## Status
Accepted

## Context
Jalada keeps people's financial records, and the desktop app keeps a copy of them on the computer. Two things could leak them without anyone noticing: a package that has a known vulnerability or that phones home, and code that sends a request somewhere other than our own server.

Some checks were already in place. CI ran `pip-audit` for the Python packages and `npm audit` for the web and desktop apps, Dependabot opened upgrades for most of the repository, and the desktop window could reach no server at all (decision 0029). But a new package was never looked at before it merged, audits only ran when code changed, Dependabot skipped the desktop app, and inside the desktop app's main process nothing stopped code from using Node's own `fetch`, which goes around Electron's request filter.

## Options considered
For reviewing new packages: reading lockfile changes by hand, a paid scanner, or GitHub's dependency review action, which is free on public repositories and reads the same advisory database as Dependabot.

For the desktop app's outgoing traffic: relying on Electron's session filter alone, or adding a check in our own code as well.

## Decision
- **New packages are reviewed on every pull request** with `actions/dependency-review-action`. It fails on a known vulnerability of moderate severity or worse, and on GPL, AGPL and SSPL licences, which would bind the app's own code.
- **Everything is audited weekly**, Python and both Node apps, in `.github/workflows/audit.yml`, besides the audits that already run with each change.
- **An advisory can be accepted only on the record.** `apps/desktop/audit-exceptions.json` names the package, the only packages allowed to bring it in, the reason and a review date. `npm run audit` fails on any other advisory, once a review date passes, when the package arrives some other way, and when an exception is no longer needed. The first entry is `tar`, which `node-gyp` uses only while installing to unpack Electron's own header archive; no `node-gyp` release accepts a fixed `tar` yet, and forcing `tar` 8 breaks the build.
- **Dependabot covers the desktop app** as well.
- **The desktop main process reaches only the API.** Requests go through one client, `apiClient`, which refuses any address but the API's exact origin before it is sent and reports only the site. Electron's session filter checks the same requests again. Node's own `fetch` is switched off when the app starts. A test reads the source and fails if anything else uses the network, or imports Node's network modules or an HTTP package.

## Consequences
- Adding a package with a copyleft licence needs this decision revisited, with a reason.
- On a private repository, dependency review needs GitHub Advanced Security; without it, the workflow has to be removed and new packages checked by hand.
- The source test reads only our code, not the packages it uses. A package that opened its own connections would have to be caught when it is reviewed.
