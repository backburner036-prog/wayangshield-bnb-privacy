# WayangShield — Private Payroll on BNB Chain

Like a wayang screen, the audience sees the shadow — never the hand.

WayangShield seals payroll intents (recipient, amount, route memo) client-side with AES-GCM 256. Only a SHA-256 commitment is meant to go onchain on BNB Chain, so payroll amounts stay private while settlement stays verifiable. No server sees plaintext; keys never leave the browser.

## Run
Open `index.html` in any modern browser. Seal an intent, then reveal it locally to verify the roundtrip.

## Test
`node test.mjs` — verifies AES-GCM seal/reveal roundtrip and commitment determinism.

## Built for
BNB Chain Privacy Hackathon ($65,000, deadline 15 Jan 2027). Nusantara identity: wayang screen metaphor, batik strip, archipelago payroll routes (Jakarta→Surabaya, Makassar→Jayapura).
