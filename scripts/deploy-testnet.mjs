// Deploy WayangShieldCommit to BSC testnet (chain 97) and publish one sample
// commitment, using a disposable testnet-only wallet.
// Usage:
//   npm i ethers solc@0.8.28   (dev-only; the web app itself has zero dependencies)
//   DEPLOYER_PRIVATE_KEY=0x... node scripts/deploy-testnet.mjs
// The key must belong to a throwaway testnet wallet funded with tBNB from a
// faucet. Never use a mainnet key here. The key is read from the environment
// and never printed.
import { readFileSync } from 'node:fs';
import solc from 'solc';
import { ethers } from 'ethers';
import { sealIntent } from '../seal.js';

const RPC = process.env.BSC_TESTNET_RPC ?? 'https://bsc-testnet-dataseed.bnbchain.org';
const key = process.env.DEPLOYER_PRIVATE_KEY;
if (!key) { console.error('DEPLOYER_PRIVATE_KEY not set (disposable testnet wallet only)'); process.exit(1); }

const source = readFileSync(new URL('../contracts/WayangShieldCommit.sol', import.meta.url), 'utf8');
const input = {
  language: 'Solidity',
  sources: { 'WayangShieldCommit.sol': { content: source } },
  settings: { optimizer: { enabled: true, runs: 200 }, outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } } },
};
const output = JSON.parse(solc.compile(JSON.stringify(input)));
const errors = (output.errors ?? []).filter((e) => e.severity === 'error');
if (errors.length) { console.error(errors.map((e) => e.formattedMessage).join('\n')); process.exit(1); }
const artifact = output.contracts['WayangShieldCommit.sol'].WayangShieldCommit;

const provider = new ethers.JsonRpcProvider(RPC);
const network = await provider.getNetwork();
if (network.chainId !== 97n) { console.error(`refusing: RPC chainId ${network.chainId}, expected 97 (BSC testnet)`); process.exit(1); }
const wallet = new ethers.Wallet(key, provider);
const balance = await provider.getBalance(wallet.address);
console.log('deployer (disposable testnet wallet):', wallet.address);
console.log('balance tBNB:', ethers.formatEther(balance));
if (balance === 0n) { console.error('wallet has no tBNB — claim from a BSC testnet faucet first'); process.exit(2); }

const factory = new ethers.ContractFactory(artifact.abi, artifact.evm.bytecode.object, wallet);
const contract = await factory.deploy();
await contract.waitForDeployment();
const address = await contract.getAddress();
console.log('WayangShieldCommit deployed:', address);
console.log('explorer: https://testnet.bscscan.com/address/' + address);

// Seal a sample intent with the shipped code and commit only its hash.
const { note } = await sealIntent({
  to: '0x000000000000000000000000000000000000dEaD',
  amount: '0.25',
  memo: 'Jakarta → Surabaya payroll',
  ts: Date.now(),
});
const tx = await contract.commit(note.commitment);
console.log('commit tx:', tx.hash);
console.log('explorer: https://testnet.bscscan.com/tx/' + tx.hash);
await tx.wait();
console.log('isCommitted:', await contract.isCommitted(note.commitment));
console.log('commitment:', note.commitment);
console.log('\nNext: set COMMIT_CONTRACT in index.html to', address, 'and update README deployment section.');
