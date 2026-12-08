**English (US)** · [Português (Brasil)](lab-4-4.pt-BR.md)

# Lab 4.4: Proof that defends itself (chain of custody)

> Written with the Feynman method: explain it simply, then check where the simple explanation breaks.

## In one sentence

Each run now seals its evidence with a signature that says who produced it and when, stores it in the vault, and anyone with access can check that nothing changed.

## The everyday picture

You hand an auditor an envelope. Three questions follow: *Is it really yours? Has anyone opened it? When was it sealed?*

- A **wax seal** that only your office can make answers the first.
- A seal that **breaks if anything inside changes** answers the second.
- A **public notary's book**, which you cannot edit, answers the third.
- And a **safe with a time lock** keeps the envelope there until someone asks.

Here the seal is a digital signature made without any private key to store, the notary's book is a public log called Rekor, and the safe is the vault from [Lab 2.5](lab-2-5.md).

## Why it matters

Without this, evidence is a story told by the person being audited. With it, the auditor runs a command and does not need to take anyone's word.

## What was built

| Plain words | Technical piece | File |
|---|---|---|
| Seal and store | A new step in the pipeline signs the bundle with Cosign and uploads it | [`grc-gate.yml`](../.github/workflows/grc-gate.yml) |
| The auditor's command | Script with three checks | [`verify-evidence.sh`](../scripts/verify-evidence.sh) |
| The safe | Object Lock vault, GOVERNANCE mode, 1 day | [`evidence-vault/`](../terraform/primitives/evidence-vault/) |

## How it works, step by step

```
Evidence files ──> one bundle ──> hash ──> sign (identity of this workflow) ──> vault ──> verify
```

1. The pipeline from [Lab 4.3](lab-4-3.md) produces its evidence files.
2. They are packed into one file, and its fingerprint (SHA-256) is computed.
3. Cosign signs it using the workflow's identity. A short-lived certificate is issued and the signature is recorded in the public log.
4. The bundle, fingerprint, signature and receipt go to the vault.
5. The verification script downloads them and checks fingerprint, signature and retention.

## Part 1: what the lab asks for

| Lab requirement | Result | Evidence |
|---|---|---|
| Pipeline with signing, upload and a final gate decision | ✅ [PR #3](https://github.com/lfkaniak/cgep-labs/pull/3), merged | [`grc-gate.yml`](../.github/workflows/grc-gate.yml) |
| Verification script, committed and executable | ✅ Done | [`verify-evidence.sh`](../scripts/verify-evidence.sh) |
| A full signed bundle in the vault | ✅ Four files for [run 48114439417](https://github.com/lfkaniak/cgep-labs/actions/runs/48114439417) | [`receipt.json`](../evidence/lab-4-4/receipt.json) |
| Verification succeeds | ✅ `CHAIN INTACT`, exit code 0 | [`verify-ok.txt`](../evidence/lab-4-4/verify-ok.txt) |
| A tampered bundle is rejected | ✅ Fingerprint no longer matches and signature is rejected | [`tamper-test.txt`](../evidence/lab-4-4/tamper-test.txt) |
| Write-up mapping the four properties | ✅ Done | [`WRITEUP.md`](../WRITEUP.md) |

Run on 2026-12-08.

### Where I departed from the guide, and why

| Guide | Here | Reason |
|---|---|---|
| The script accepts any signer (`.*`) | Only this repository's `grc-gate` workflow, from `main` or a pull request | Otherwise a signature made by any other GitHub repository would be accepted |
| Role may read, write and locate the whole vault | Only read and write under `runs/`, removed after the lab | Least privilege |
| Cosign 2.2.4, action pinned by tag | Cosign 3.1.3, action pinned by commit | Same version used to verify |

## Part 2: additional points of attention (extra, beyond the lab)

| Area | What happens | How I know |
|---|---|---|
| 🔴 **Object Lock does not stop overwriting** | The guide says the vault refuses to overwrite a file. It accepted: a new version was created. The original version was kept | Tested on a copy, [`tamper-test.txt`](../evidence/lab-4-4/tamper-test.txt) |
| 🟠 The script reads the newest version | After an overwrite, verification fails even though the good original still exists. It does not use the version recorded in the receipt | Same test |
| 🟠 The receipt is not signed | Someone able to write to the vault could replace it | Reading the pipeline |
| 🟠 The commit in the receipt is temporary | For a pull request it names a test merge commit that is not in the history of `main` | Checked against the repository |
| 🟠 Pull requests can write evidence | While the permission exists, a run from a branch of this repository could add versions under any run | Reading the permission and trust policy; not tested |
| 🟡 One day, with a master key | GOVERNANCE mode and 1 day of retention are lab settings | See [Lab 2.5](lab-2-5.md) |
| 🟡 Public and permanent | The signature record in the public log cannot be removed | [`transparency-log.txt`](../evidence/lab-4-4/transparency-log.txt) |
| 🟡 Not tested | A signed bundle from a *failing* run, and a signature made by another repository (only a different required identity was tested) | |

What is **not** left running: the role's write permission was removed. As a result, **new pull requests will fail at the signing step** until the vault and the permission are set up again. The check fails closed, which is intended.

## Words used

| Word | Meaning |
|---|---|
| Chain of custody | The record showing who produced the proof and that it was not altered |
| Digital signature | A mathematical seal tied to an identity |
| Cosign and Sigstore | Free tools and public services for signing without managing keys |
| Rekor | Sigstore's public log, where each signature is recorded with its time |
| Hash (SHA-256) | A fingerprint of a file |
| Object Lock | An S3 feature that blocks removal of a file version until a date |
| Version | S3 keeps each write of the same name as a separate copy |

## Try it yourself

```bash
# needs read access to the vault and Cosign installed
bash scripts/verify-evidence.sh <run_id> --vault <vault-name> --profile default
```

The lab vault is temporary, so past runs can only be verified while it exists.
