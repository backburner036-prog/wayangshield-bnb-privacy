# WayangShield — FAQ

## What is this?

Private payroll intents on BNB Chain testnet, sealed client-side with AES-GCM-256 (fresh key and IV per intent, plaintext padded to a fixed length).

## Who made it?

AKAS (Aksara Labs). See the README for the full story and credits.

## How do I check it works?

Run the project check from the repository root:

```bash
node --check seal.js && node --check test.mjs
```

CI runs the same path on every pull request.

## Is it safe to use with real money / real data?

Testnet only. Sealing keys must never be committed, logged, or sent anywhere; losing a key means the intent cannot be opened. This is a demo, not audited production cryptography.

## Can I copy or modify it?

Check the `LICENSE` file in this repository; it states the terms. Keep the
copyright and licence notices when you reuse the code.

## Where do I report a bug or ask for a feature?

Open a GitHub issue using the templates in `.github/ISSUE_TEMPLATE/`.
Never paste secrets or personal data into an issue.
