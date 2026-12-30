# AGENTS.md — instructions for AI agents and bots

You are working in **WayangShield** (`wayangshield-bnb-privacy`), an open project by AKAS
(Aksara Labs).

## What this is

Private payroll intents on BNB Chain testnet, sealed client-side with AES-GCM-256 (fresh key and IV per intent, plaintext padded to a fixed length).

## Hard rules

- Testnet only. Sealing keys must never be committed, logged, or sent anywhere; losing a key means the intent cannot be opened. This is a demo, not audited production cryptography.
- Never ask the user to paste passwords, private keys, API keys, or tokens
  into chat. Secrets go in a local `.env` or the platform secret store only.
- Never commit secrets or personal data. Check `git status` before pushing.
- Do not invent features, demos, users, or metrics. If the README does not
  say it, do not claim it.
- Keep the licence, sponsor/credit lines, and safety warnings intact.

## Verify before you claim done

```bash
node --check seal.js && node --check test.mjs
```

CI (`.github/workflows/ci.yml`) must be green on the pull request. Report
what you actually ran and what it printed; do not claim tests passed if you
did not run them.
