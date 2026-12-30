# WayangShield — Private Payroll Intents on BNB Chain (Testnet)

[![Deploy GitHub Pages](https://github.com/backburner036-prog/wayangshield-bnb-privacy/actions/workflows/pages.yml/badge.svg)](https://github.com/backburner036-prog/wayangshield-bnb-privacy/actions/workflows/pages.yml)

**Docs:** [FAQ](FAQ.md) · [AGENTS.md](AGENTS.md) · [CHANGELOG](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)

Like a wayang screen, the audience sees the shadow — never the hand.

WayangShield seals payroll intents (recipient, amount, route memo) client-side with AES-GCM-256, a fresh key and IV per intent, and the plaintext padded to a fixed 256 bytes so ciphertext length leaks neither the amount's digit count nor the route. Only a 32-byte SHA-256 commitment of the ciphertext goes onchain — live today on BNB Chain testnet; the amount, recipient, and memo stay in the browser. No server sees plaintext.

## What's real / roadmap

Real today, in this repo:

- `seal.js` — seal/open core shared by the page and the tests: AES-GCM-256, fixed-length padding, `SHA-256(ciphertext)` commitment, commitment verification, key export/import so a recipient holding the exported key can open the note offchain.
- `index.html` — seal, reveal locally, export note + key for a recipient, open an exported note, and a "Commit onchain (BSC testnet)" button wired to the deployed contract on chain 97 (see Deployment).
- `contracts/WayangShieldCommit.sol` — minimal `commit(bytes32)` registry with a `Committed` event; `scripts/deploy-testnet.mjs` deploys it and publishes a sample commitment from a disposable testnet wallet.
- `test.mjs` — tests the shipped `seal.js`, including negative tests (wrong key, tampered ciphertext, rehashed tamper, oversized intent).

Not yet shipped (roadmap, do not read the claims above as covering these):

- Mainnet is not deployed: the live deployment below is BSC **testnet** only.
- No payment execution: WayangShield seals and anchors intent; it does not move BNB.
- No secure key transport: the exported key must reach the recipient over a secure channel the users choose. X25519 key wrapping to a recipient public key is planned.
- No batching yet: one commitment per intent. A Merkle root over many intents in one tx is planned.

## Deployment (BSC testnet)

- Contract: [0x4F305D8A01B27b299Ad0E32f41be33B769065A15](https://testnet.bscscan.com/address/0x4F305D8A01B27b299Ad0E32f41be33B769065A15) (deployed 20 Dec 2026, disposable testnet wallet)
- Sample commitment tx: [0xd7a63b61241526c9d83825599ec8783342a57dac0ecafd2c7d30500ddf15ecbe](https://testnet.bscscan.com/tx/0xd7a63b61241526c9d83825599ec8783342a57dac0ecafd2c7d30500ddf15ecbe) (`isCommitted` verified true on-chain)
- Live app: GitHub Pages workflow in `.github/workflows/pages.yml`; served at https://backburner036-prog.github.io/wayangshield-bnb-privacy/

To deploy: fund a disposable testnet wallet with tBNB from a faucet, then
`npm i ethers solc@0.8.28 && DEPLOYER_PRIVATE_KEY=0x... node scripts/deploy-testnet.mjs`
(never a mainnet key). Paste the printed contract address into `COMMIT_CONTRACT` in `index.html` and record contract + tx above.

## Threat model

What the chain (and anyone watching it) learns from a commitment tx: the payer address, the timestamp, the number of commitments, and 32 bytes that reveal nothing about recipient, amount, or memo. Because every intent gets a fresh 256-bit key, the commitment cannot be brute-forced from a guessable salary or a known address — hashing the ciphertext, not the plaintext, is the point.

What stays private: recipient, amount, memo, and the key, as long as the note + key are shared over a secure channel and the browser is not compromised. Whoever holds the exported key can open the note; there is no revocation. Padding fixes ciphertext length, but timing and count of commitments are still public metadata — a payer committing exactly on payday still shows a rhythm. This is intent privacy, not anonymity: it does not hide that a payer published commitments, and it does not execute or hide the eventual payment itself.

Three more limits, stated plainly. (1) `commit` is permissionless: anyone can commit any 32-byte value, and the contract records `msg.sender` as the payer without checking that this sender sealed anything — a front-runner can copy a pending commitment from the mempool and commit it first, becoming the recorded payer. Binding the commitment to the payer (hashing the sender address into it, or an EIP-712 signature) is roadmap. (2) The recipient address is encrypted data only — the key is not bound to it, so "recipient" means "whoever holds the key" until key wrapping ships. (3) The export bundles note and key in one JSON object; sending them over two separate channels is safer. The Commit button returns a transaction hash as soon as the wallet accepts it — confirmation is visible on BscScan, not in the page.

## Run

Open `index.html` via any static server (ES modules need http(s), not `file://`), e.g. `npx serve .`, or use the GitHub Pages deployment. Seal an intent, reveal it locally, or export note + key for the recipient to open.

## Test

`node test.mjs` — imports the shipped `seal.js`: roundtrip, recipient key export, fixed-length padding, commitment verification, and negative tests (wrong key, tampered/rehashed ciphertext, oversized intent). Zero dependencies.

## Built for

BNB Chain Privacy Hackathon ($65,000, deadline 16 Jan 2027 11:00 WIB). Nusantara identity: wayang screen metaphor, batik strip, archipelago payroll routes (Jakarta→Surabaya, Makassar→Jayapura).

**Docs:** [Development guide](docs/DEVELOPMENT.md)

**Docs:** [Troubleshooting](docs/TROUBLESHOOTING.md)
