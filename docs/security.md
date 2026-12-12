# Security checks

The security checks this suite owns, and what to do when one is red.
They come from lesson 2.9.7. They look at the suite's own repository:
the packages it depends on and the commits it holds. Checks against a
running shop are not here.

The `security` job in `.github/workflows/tests.yml` runs both checks
on every pull request, after every merge and every night. It needs no
shop and no install.

## Why a test suite needs them

A test suite ships nothing to customers, so it can look as if it has
nothing to protect. It does:

- **Its packages run where the secrets are.** `npm ci` runs code from
  every package, on the pipeline's machine, beside the account pool's
  password and the job's token (2.8.6). Every package is a
  devDependency, and every one of them runs there.
- **Its history is public.** Anyone can read every commit of a public
  repository, deleted lines included.

So the suite checks all its packages, never only the ones a product
would ship (`npm audit --omit=dev` is for a product, not for a suite).

## Packages: npm audit

```bash
npm audit --audit-level=high
```

`npm audit` sends the package names and versions in
`package-lock.json` to the npm registry, and lists each package that a
published advisory names. It runs nothing from the packages. With
`--audit-level=high` it exits with 1 when any finding is high or
critical, and with 0 otherwise, while still listing every finding.

| Severity       | What happens                                             |
| -------------- | -------------------------------------------------------- |
| Critical, high | The job is red. Fix it before the merge                  |
| Moderate, low  | Listed in the job's log; the person on triage reads them |

For each finding, ask in this order:

1. **Is there a fixed version?** `npm audit fix` takes it when it
   stays inside the version range in `package.json`. Read what it
   changed before you commit.
2. **Does the fix break something?** `npm audit fix --force` may
   install a major version, or an older one. Never run it without
   reading what it will install: it printed a downgrade for the
   services on 12 December 2026.
3. **Is the package needed at all?** Remove it, or replace it with
   one that is kept up to date.
4. **No fix yet, and the package stays?** A package deep in the tree
   can be moved to a fixed version with `overrides` in `package.json`.
   `npm audit` has no list of accepted findings; a team that must live
   with one for a while writes it below, with an owner and a date, as
   a quarantine has (2.6.8), and checks it with a tool that has such a
   list.

A night run can turn red with no change to the code: an advisory
published that day names a package the suite already had.

## Secrets: gitleaks

```bash
docker run --rm --volume "$PWD:/repo" zricethezav/gitleaks:v8.30.1 git /repo --redact
```

gitleaks reads every commit and looks for text that looks like a
secret: a known token format, or a long random value next to a word
like `password` or `key`. It exits with 1 when it finds one. It finds
only what looks like a secret: a short, guessable password next to an
unremarkable name passes.

When it finds one:

1. **Treat the secret as known.** Deleting it in a new commit does not
   take it out of the history, and a public repository may have been
   copied already.
2. **Rotate it**: replace it where it is used, so the old value stops
   working (2.8.6). For the pool's password, change the password of
   every pool account and the repository secret.
3. **Then clean up.** Move the value out of the code into an
   environment variable or a repository secret. Rewriting the history
   is a choice for the repository's owner, and it comes after the
   rotation, never instead of it.
4. **Not a secret?** An invented value in a test can look like one.
   Add the finding's fingerprint to `.gitleaksignore`, in a pull
   request, so a person reviews it.

## What it measured

On 12 December 2026, on the course's Mac (Apple M2 Pro, 12 cores,
16 GB, macOS 26.5.2):

- `npm audit` on the suite: 0 vulnerabilities.
- gitleaks over the suite's history: 292 commits, no leaks, under two
  seconds.

## Accepted findings

None. A finding accepted for a while gets one row here: the advisory,
the package, why it stays, its owner, and the date to look again.
