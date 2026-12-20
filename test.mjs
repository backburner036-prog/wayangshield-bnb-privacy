// Tests the shipped code: imports seal.js, the same module index.html loads.
// Run: node test.mjs
import assert from 'node:assert/strict';
import {
  sealIntent, openNote, verifyCommitment, exportKeyBase64Url,
  base64UrlToBytes, bytesToBase64Url, CIPHERTEXT_BYTES,
} from './seal.js';

const intent = { to: '0x000000000000000000000000000000000000dEaD', amount: '0.25', memo: 'Jakarta → Surabaya payroll', ts: 1766300000000 };

// Roundtrip: local reveal with the in-memory key.
const { note, key } = await sealIntent(intent);
assert.deepEqual(await openNote(note, key), intent, 'local roundtrip');

// Recipient reveal: exported key string opens the note in a fresh context.
const exported = await exportKeyBase64Url(key);
assert.deepEqual(await openNote(note, exported), intent, 'recipient roundtrip via exported key');

// Commitment verifies against the ciphertext.
assert.equal(await verifyCommitment(note), true, 'commitment verifies');
assert.match(note.commitment, /^0x[0-9a-f]{64}$/, 'commitment is 32 bytes hex');

// Padding: ciphertext length is fixed regardless of amount digits / memo length.
const small = await sealIntent({ to: '0xdead', amount: '1', memo: 'a', ts: 1 });
const big = await sealIntent({ to: intent.to, amount: '123456.789', memo: 'Makassar → Jayapura payroll, bonus included', ts: 2 });
for (const n of [note, small.note, big.note]) {
  assert.equal(base64UrlToBytes(n.ciphertext).length, CIPHERTEXT_BYTES, 'fixed ciphertext length (256B pad + 16B tag)');
}

// Fresh key+IV: sealing the same intent twice gives different commitments.
const again = await sealIntent(intent);
assert.notEqual(again.note.commitment, note.commitment, 'same intent, different commitment');
assert.notEqual(again.note.ciphertext, note.ciphertext, 'same intent, different ciphertext');

// Negative: wrong key must fail (GCM tag).
const other = await sealIntent(intent);
await assert.rejects(openNote(note, other.key), 'wrong key rejected');
await assert.rejects(openNote(note, await exportKeyBase64Url(other.key)), 'wrong exported key rejected');

// Negative: tampered ciphertext must fail, both via commitment and via GCM.
const tamperedBytes = base64UrlToBytes(note.ciphertext);
tamperedBytes[10] ^= 0xff;
const tampered = { ...note, ciphertext: bytesToBase64Url(tamperedBytes) };
assert.equal(await verifyCommitment(tampered), false, 'tampered note fails commitment check');
await assert.rejects(openNote(tampered, key), 'tampered ciphertext rejected');
// Even if the attacker recomputes the commitment, the GCM tag still rejects.
const { commitmentOf } = await import('./seal.js');
const rehashed = { ...tampered, commitment: await commitmentOf(tamperedBytes) };
await assert.rejects(openNote(rehashed, key), 'rehashed tampered ciphertext rejected by GCM tag');

// Negative: oversized intent is rejected instead of leaking length.
await assert.rejects(sealIntent({ to: '0xdead', amount: '1', memo: 'x'.repeat(300), ts: 1 }), /too large/, 'oversized intent rejected');

console.log('PASS seal/open roundtrip, recipient key export, fixed-length padding, commitment verify');
console.log('PASS negative: wrong key, tampered ciphertext, rehashed tamper, oversized intent');
console.log('sample commitment', note.commitment);
