**English (US)** · [Português (Brasil)](lab-6-1.pt-BR.md)

# Lab 6.1: A manual a computer can read (OSCAL)

> Written with the Feynman method: explain it simply, then check where the simple explanation breaks.

## In one sentence

The security controls this project meets are now written in a format a program can read and check, and each claim points at its proof.

## The everyday picture

Think of a construction site:

- The city **building code** lists every possible rule (the *catalog*).
- Your **project checklist** picks only the rules that apply to it (the *profile*).
- The **spec sheet** says how each part meets each rule (the *component definition*).
- The **receipts stapled** to the sheet prove what it says (the *evidence links*).

An inspector starts at the building code, follows it to the spec sheet and ends at the receipt, without calling anyone.

## Why it matters

Documentation is usually text someone reads and trusts. Here every line is checkable: you can ask a program whether the link exists and whether the proof matches what was claimed.

## What was built

| Plain words | Technical piece | File |
|---|---|---|
| The spec sheet | Component definition of the `compliant-s3` module | [`compliant-s3.json`](../oscal/components/compliant-s3.json) |
| The project checklist | Profile with four controls | [`cge-p-minimum.json`](../oscal/profiles/cge-p-minimum.json) |
| The receipt checker | Script that tests every link and the hash | [`check-oscal-evidence.ts`](../scripts/check-oscal-evidence.ts) |

The four NIST SP 800-53 controls and the Terraform resource that meets each:

| Control | What it ensures | Resource |
|---|---|---|
| `sc-28` | Data encrypted at rest | `aws_s3_bucket_server_side_encryption_configuration.primary` |
| `ac-3` | Public access blocked | `aws_s3_bucket_public_access_block.primary` |
| `au-3` | A record of what was accessed | `aws_s3_bucket_logging.primary` |
| `cm-6` | Required tags | `aws_s3_bucket.primary` (provider default tags) |

## How it works

```
NIST catalog ──> Profile (4 controls) ──> Resolved profile (with full text)
Component ──> requirement ──> link ──> signed run ──> public log (Rekor)
```

## Part 1: what the lab asks for

| Lab requirement | Result | Evidence |
|---|---|---|
| `trestle validate` returns `VALID` for the component and the profile | ✅ Both | [`trestle-validate.txt`](../evidence/lab-6-1/trestle-validate.txt) |
| `profile-resolve` produces the resolved profile | ✅ Four controls with full text; the resolved catalog is also `VALID` | Same file |
| An evidence link points at a real signed object **in the vault** | ⚠️ **Partial.** The vault was destroyed the same day, as planned. The links point at public items, and the bundle was verified outside the vault | [`evidence-links-check.txt`](../evidence/lab-6-1/evidence-links-check.txt), [`traversal.txt`](../evidence/lab-6-1/traversal.txt) |
| Files copied to `oscal/` and a README saying where the evidence is | ✅ Done | [`oscal/README.md`](../oscal/README.md) |

Run on 2026-12-09 with `trestle` 5.2.2.

### Where I departed from the guide, and why

| Guide | Here | Reason |
|---|---|---|
| `s3://` evidence link to the vault | Public links: the run, the receipt and the Rekor entry | An auditor has no AWS credentials, and the vault no longer exists |
| One hash in prose | Each requirement carries `evidence-sha256` | Ties the claim to one specific bundle |
| NIST catalog from the `main` branch | Pinned to tag `v1.5.0` | The guide itself recommends pinning |
| UUIDs generated with Python | `crypto.randomUUID()` in Bun | Version 4, without writing Python |
| `pip install compliance-trestle` | Isolated environment, package hash checked | Third-party tool, installed without `sudo` |
| `provider` role left undeclared | Declared in the metadata | The referenced role has to exist |
| Nothing checks the links | New script, tested against wrong data | The guide admits OSCAL does not check links |

## Part 2: additional points of attention (extra, beyond the lab)

| Area | What happens | How I know |
|---|---|---|
| 🔴 **The capstone needs a live vault** | The brief requires links that "resolve to real signed objects in your vault". With the vault destroyed, that is only met if a new vault exists at grading time | [Capstone brief](https://github.com/GRCEngClub/cgep-labs/blob/main/guides/07_01_capstone_brief.md) |
| 🟠 **The proof is a plan, not the built infrastructure** | The signed bundle holds the Terraform plan: what *would* be created. It does not prove the bucket exists with those settings. How to close the gap is in the extra section below | Contents of the bundle |
| 🟠 The guide's `s3://` link is useless to a third party | Opening it takes credentials, which contradicts the idea of auditing without logging into any console | Reading the guide |
| 🟠 Validation did not check the version | I expected a version conflict and **there was none**: `trestle` 5.2.2 accepted `oscal-version 1.1.3` and resolved catalogs `1.1.3`, `1.2.2` and `1.2.3`. `VALID` does not prove version consistency | Test in a throwaway workspace |
| 🟠 The `au-3` mapping is a judgment | S3 access logging records the content of access events, but the mapping is interpretive | Reading the control |
| 🟡 Install with partial verification | Only the main package hash was checked; the other 38 dependencies came from PyPI without pinned hashes | Local frozen list |
| 🟡 The resolved profile is not published | It is generated, validated and discarded | |

### Extra: how to also prove the built infrastructure (not done here)

> This is an idea that came up while writing this page. It is **extra**: the lab does not ask for it, and it was **not built**. It is a proposal for the capstone.

The signed bundle proves intent. Proving what exists takes one more layer, and the pieces are cheap:

| Layer | What it proves | How |
|---|---|---|
| Plan (today) | What the code meant to create | Signed `plan.json` |
| Apply | That the creation happened | `apply` on merge, which the capstone already asks for |
| Observed state | How each resource actually is | Read-only cloud queries after the `apply`, such as `get-bucket-encryption`, signed into the same bundle |
| Watching | That it stays that way | A scheduled `terraform plan` (exit code 2 means drift) and AWS Config rules |

What makes it work:

- **One commit in both.** The bundle records the same commit for the plan and the observed state; otherwise nothing shows the state came from that plan.
- **Two links per requirement.** One to what the code said, one to what the account showed.
- **Read-only access.** The pipeline role has no permissions today; it would need read access to those resources and nothing more.
- **A moment, not a guarantee.** A snapshot proves one instant. Manual changes afterwards only show up in the watching layer. Lab 5.2 observed deployed settings in the same spirit: for example, Security Hub reported the account-level S3 public access block as off.

## Words used

| Word | Meaning |
|---|---|
| OSCAL | NIST format for describing controls in a machine-readable way |
| Catalog | The library of controls, here NIST SP 800-53 Rev 5 |
| Profile | The selection of controls the project takes on |
| Component definition | How a piece of software meets each control |
| `trestle` | NIST's open source tool for writing and validating OSCAL |
| Rekor | A public log where each signature is recorded with its time |

## Try it yourself

```bash
bun scripts/check-oscal-evidence.ts oscal/components/compliant-s3.json
```
