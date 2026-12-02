---
title: "Karnak: security reconnaissance for codebases"
summary: A scanner for hardcoded secrets, dangerous code, vulnerable dependencies, leaked files, secrets still in git history and risky CI/CD, built on the Python standard library alone.
kind: project
project: karnak
stack: [Python, SARIF, OSV.dev]
repo: https://github.com/celestial-zenny/Karnak
order: 3
---

Karnak scans a codebase and reports what an attacker would look for first: hardcoded credentials, dangerous code patterns, known-vulnerable dependencies, files that should never have been committed, secrets deleted from the code but still in git history, and risky CI/CD setups. It is part of my CodeRecon platform, and it is alpha (0.2.0). The codebase scanner works end to end; the live-probing phase is deliberately gated and not built yet.

```
$ karnak code .

  high  high  pattern.python.os-system  patterns · via ast (parsed code)
    Command executed through a shell
    deploy.py:14:5
      os.system("rsync -a " + target)
    fix: Use subprocess.run([...]) with an argument list and no shell.
```

## What it checks

- **secrets**: credentials, API tokens, private key material.
- **patterns**: 183 checks, 26 real AST checks for Python and 157 regex rules across other languages and IaC.
- **deps**: manifests resolved against OSV.dev advisories, with a cache. `--offline` skips it with a recorded reason instead of silently passing.
- **artifacts**: `.env` files, keys, Terraform state, credential files, shell histories and dumps, found through `git ls-files` so force-added files are caught too.
- **githist**: secrets removed from the code but still in every clone. They look fixed and are rarely rotated.
- **cicd**: untrusted event text pasted into GitHub Actions `run:` steps, `pull_request_target` checking out PR code, unpinned third-party actions, `write-all` tokens, Dockerfiles running as root.

Output goes to the terminal, JSON, SARIF for GitHub code scanning, or a single self-contained HTML report with a plain-English verdict that I can hand to a client. For people who don't use a terminal there's `karnak ui`, and a double-click app for Windows, macOS and Linux.

## The rules it holds itself to

These are the design decisions I care most about:

- **Zero required dependencies.** Standard library only, so it drops onto a host where you can't install anything.
- **Severity and confidence stay separate.** Collapsing them into one number is what gets scanners muted.
- **No credential is ever printed in full**, in any output: `AKIA...LE (20 chars)`.
- **No network validation of secrets by default.** Validating a key means sending it to a third party, so it's opt-in.
- **Regex findings are labeled heuristic.** Every finding says whether a parser or a pattern found it.
- **Skips are reported with a reason.** A scanner that silently does nothing is worse than one that errors, because it reports success.
- **Exit code 2 outranks 1.** An incomplete scan must never report "found things" as if it were whole.

Scanning an untrusted repository can't run code from its `.git/config`: git runs with the repo's hooks, diff drivers, filters and fsmonitor disabled.

## Measuring noise

A scanner nobody trusts gets switched off, so noise is measured, not guessed. A corpus script scans 17 pinned public repositories: ten ordinary projects, where findings are nearly all noise, and seven deliberately vulnerable apps like Juice Shop and DVWA. A rise on the ordinary ones fails the run; a fall on the vulnerable ones is flagged as possible lost recall.

## Licence

Versions up to 0.2.0 are Apache 2.0. Newer versions are Fair Source (FSL-1.1): free to use for anything except a competing product, and each version becomes Apache 2.0 two years after release.
