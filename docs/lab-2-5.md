**English (US)** · [Português (Brasil)](lab-2-5.pt-BR.md)

# Lab 2.5: Proof that is hard to erase (AWS)

> Written with the Feynman method: explain it simply, then check where the simple explanation breaks.

## In one sentence

I packed the proof of how a system was built into one file, locked it in a vault, tried to delete it, and the cloud said no.

## The everyday picture

A photo of a locked door says "I once saw it locked". An auditor wants more.

Imagine instead that you:

1. put the building plans, the inspection report and the date into an **envelope**,
2. write a **fingerprint** of each page on a list inside it, so a changed page no longer matches,
3. drop the envelope into a **safe with a time lock** that will not let it be removed before a set date,
4. keep the **receipt** that identifies that exact envelope.

That envelope is the evidence bundle. The safe is the evidence vault.

## Why it matters

Months after a change, someone asks: "Was it really configured safely back then?" A good answer needs three things:

- **Integrity:** the proof has not changed.
- **Attribution:** you can tell where it came from.
- **Reproducibility:** someone else can run the same steps and compare.

## What was built

- [`terraform/primitives/evidence-vault/`](../terraform/primitives/evidence-vault/): the vault (7 resources).
- [`scripts/capture-evidence.sh`](../scripts/capture-evidence.sh): the script that packs and sends the evidence.

The thing being documented is the storage from [Lab 2.3](lab-2-3.md), created again for this run.

| Plain words | Technical setting | Control (NIST SP 800-53, my mapping) |
|---|---|---|
| The safe has a time lock | S3 Object Lock, GOVERNANCE mode, 1 day | AU-9, protection of audit information |
| Proof is kept for a set time | Default retention rule | AU-11, audit record retention |
| Changed pages are noticed | SHA-256 hash of each file in `manifest.json` | SI-7, information integrity |
| Contents are scrambled on disk | AES-256 server-side encryption | SC-28, protection of information at rest |
| The public cannot look in | Public access block, all four flags | AC-3, access enforcement |
| Ordinary users cannot remove the safe | Bucket policy that denies deleting the bucket to anyone but the account root | AC-3, access enforcement |

## How it works, step by step

```
Terraform workspace ──> capture script ──> bundle + fingerprints ──> locked vault ──> receipt
```

1. Build the vault. Object Lock must be switched on when the bucket is created.
2. Create the Lab 2.3 storage again, so there is something real to document.
3. Run the capture script. It collects four files: the plan, the state, the latest code commit and the tool version.
4. The script computes a SHA-256 hash for each file, compresses them and uploads one bundle.
5. The vault applies the time lock by itself at upload. Nobody has to remember to do it.
6. Try to delete the bundle.
7. Remove everything.

## How we know it works

Run on 2026-12-08.

| Check | Result | File |
|---|---|---|
| Upload accepted | A unique version identifier was returned | [`receipt.json`](../evidence/lab-2-5/receipt.json) |
| Time lock applied automatically | GOVERNANCE, until the next day | [`retention.json`](../evidence/lab-2-5/retention.json) |
| Downloaded files match their fingerprints | 4 of 4 match, none empty | [`integrity-check.txt`](../evidence/lab-2-5/integrity-check.txt) |
| Deleting the locked version | **AccessDenied**, and the file was still there | [`delete-denied.txt`](../evidence/lab-2-5/delete-denied.txt) |

## Where the simple explanation breaks

This is the most important section.

- **The time lock has a master key.** GOVERNANCE mode lets an identity with the right permission bypass it on purpose. I did exactly that during cleanup. In production, COMPLIANCE mode is used: nobody can remove the object before the date, not even the account root.
- **The "do not delete the safe" rule can itself be removed.** Whoever can delete the bucket policy can then delete an empty bucket. Terraform did that during cleanup.
- **Only removal of a specific version was tested.** On a versioned bucket, a delete request without a version identifier normally just hides the file behind a marker. That case was not tested here.
- **Fingerprints inside the envelope are not a signature.** They show accidental change. Someone who rebuilds the whole bundle could recompute them. Signing with Cosign was an optional step and was not done.
- **The original bundle no longer exists.** It was removed with the vault after the lab. The files above record what happened, but you cannot download that bundle today. You can run the steps again.
- **The script hides some errors.** If the plan or state could not be read, it would continue. That is why the downloaded files were checked for content.
- The lab guide uses region `us-east-1`. This account only allows `us-east-2`.

## Words used

| Word | Meaning |
|---|---|
| Evidence | Material an auditor can check, instead of someone's word |
| Chain of custody | The record showing proof was not altered between collection and review |
| Hash (SHA-256) | A fingerprint of a file: change one character and it changes completely |
| Object Lock | An S3 feature that blocks removal of a file version until a date |
| Retention | How long something must be kept |
| Account root | The owner identity of an AWS account |
| Cosign | A tool that digitally signs files |

## Try it yourself

```bash
cd terraform/primitives/evidence-vault
terraform init && terraform apply
VAULT=$(terraform output -raw vault_name)
cd ../../..
bash scripts/capture-evidence.sh \
  --workspace terraform/primitives/compliant-s3 \
  --run-id test-001 --vault "$VAULT"
```

The Lab 2.3 workspace must be applied first. Clean up both afterwards.
