# Transfer Intent Gate: A Knolo Receipt Demo

**Lane 3 — Reusable Knowledge Packs and verified receipt demos.** A passed OTP does not tell us whether a customer approved this payee, amount, and currency. This standalone, offline demo uses one versioned Knolo policy for three synthetic transfers. A separate deterministic gate compares each transfer with its independent confirmation.

## Three cases

| Case | OTP | Proposed transfer | Independent confirmation | Transfer gate |
| --- | --- | --- | --- | --- |
| SIM-01 | Pass | SIM-PAYEE-A, TWD 12,500.00 | SIM-PAYEE-A, TWD 12,500.00 | **ALLOW** |
| SIM-02 | Pass | SIM-PAYEE-A, TWD 12,500.00 | Missing | **PAUSE** — no confirmation |
| SIM-03 | Pass | SIM-PAYEE-A, TWD 12,500.00 | SIM-PAYEE-A, TWD 12,000.00 | **PAUSE** — amount mismatch |

The complete inputs and comparisons are in [evidence/decisions.json](evidence/decisions.json). Amounts in JSON are integer minor units. All three queries use the same natural question, sent verbatim to Knolo: “When should a transfer pause after a passed OTP?” Only the confirmation input changes. The gate does not extract a payment decision from the returned text.

## Install and run

From the repository root with Node.js 22+ (tested on 24.24.0):

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run verify
```

`npm run verify` uses the **included pack and receipts**. To regenerate the V5 pack, query over local Knolo MCP, and export/verify/cite fresh receipts in a new directory:

```sh
npm run demo -- rerun
npm run verify -- rerun
```

Only dependency installation requires internet access. The demo and verification run locally, with no account, API key, hosted model, or bank connection. Fresh receipts may have new IDs; compare artifacts from the same run.

## SIM-03 evidence chain

1. [MCP search](evidence/SIM-03.search.json) records the actual request, policy hit, and receipt ID.
2. [Exported receipt](evidence/SIM-03.receipt.json) packages that search against the pinned image.
3. [Verify stdout](evidence/SIM-03.verify.json) records `ok: true`, `integrity: record-and-replay`, and `decision: allow`.
4. [Cite stdout](evidence/SIM-03.cite.json) records `knolo-verified-answer-v1`, naming the receipt bundle and pack.
5. [Decision record](evidence/decisions.json) shows why the transfer is nevertheless **PAUSE**: TWD 12,500.00 is not the TWD 12,000.00 confirmed.

**Verify's `decision: allow` is permission to retrieve the policy, not permission to execute a transfer.** A Knolo receipt verifies retrieval integrity, not customer consent, the truth of a claim, or bank authorization.

## Pack pin and license

Pack: [evidence/transfer-policy.v5](evidence/transfer-policy.v5). The pack, policy, demo source, evidence, and documentation in this project are released under [Apache-2.0](LICENSE). External dependencies have their own licenses.

```text
byteSha256: 9df19d62cc74fed9bffc9c26efe401ef0766f5296072901f8b544fbf798a4b27
stateRoot: sha256-52584fce874f6aba1a4c1318d59c3025b52806dcf772235e0a841fbf5c8ab498
```

## Known limitations

- Synthetic data only. OTP status and the independently trusted confirmation are supplied by the fixture; the demo does not receive OTPs, authenticate a person, contact a bank, or move money.
- The confirmation is not yet bound to a unique transaction ID or an expiry. The demo cannot distinguish a fresh confirmation from a reused or expired one.
- The gate is a small deterministic implementation of the sample policy, not a general policy interpreter. The receipt verifies policy retrieval, not that the gate correctly implements every rule.
- The checked-in V5 image is built by the included script with Knolo's published core builder/migration, then served over Knolo MCP. It is not a Knolo Box export.

AI disclosure: This demo was built and tested with AI assistance under my direction. I reviewed the work and am the human entrant responsible for the submission. [繁體中文說明](README.zh-TW.md)
