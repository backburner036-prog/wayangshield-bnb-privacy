# Contributing to WayangShield

Thanks for looking. This is a small open project by AKAS (Aksara Labs).

## Ground rules

- Read `README.md` first; it is the source of truth for what this project is.
- Testnet only. Sealing keys must never be committed, logged, or sent anywhere; losing a key means the intent cannot be opened. This is a demo, not audited production cryptography.
- Never commit secrets, tokens, keys, `.env` files, or personal data.
- Keep changes small and explain why in the pull request description.

## Before you open a pull request

Run the project check and make sure it passes:

```bash
node --check seal.js && node --check test.mjs
```

CI runs the same smoke/test path on every pull request. A red CI means the
change is not ready to merge yet.
