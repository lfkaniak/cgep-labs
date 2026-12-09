**English (US)** · [Português (Brasil)](README.pt-BR.md)

# cgep-labs

Lab work for the **Certified GRC Engineering Professional (CGEP)** program by the [GRC Engineering Club](https://github.com/GRCEngClub/cgep-labs).

Compliance as code: infrastructure built with Terraform, controls enforced with policy as code (OPA/Rego, Conftest), and evidence captured, signed and kept with chain of custody.

## In plain words

Companies promise to protect data. This repository practices how to **keep that promise automatically and prove it**:

1. **Describe** safe infrastructure in text files, so safety does not depend on memory.
2. **Check** the description against rules before anything is built.
3. **Keep proof** of what was built, in a place where it is hard to erase.

Each finished lab has a page written with the Feynman method: a plain explanation first, the technical detail next, and an honest list of what the lab does **not** prove.

## Layout

```
docs/                   One plain-language explanation per finished lab
terraform/primitives/   Standalone units deployed directly
terraform/baselines/    Account-wide configuration
terraform/modules/      Reusable compliance modules
scripts/                Shared scripts
evidence/lab-X-Y/       Captured proof, one folder per lab
```

Code and evidence are kept apart on purpose: a reviewer finds every artifact for a lab in `evidence/lab-X-Y/`.

## Labs

| Lab | Topic | The question it answers | Status | Explanation |
|-----|-------|-------------------------|--------|-------------|
| 2.3 | First compliant resource (AWS S3) | Can storage be safe from the moment it is born? | ✅ | [Read](docs/lab-2-3.md) |
| 2.4 | Terraform modules for compliance (GCP) | Can a safe pattern be reused so users cannot switch safety off? | ⏳ | |
| 2.5 | IaC as compliance evidence (AWS) | Can proof be stored so it is hard to erase? | ✅ | [Read](docs/lab-2-5.md) |
| 3.3 | Compliance policies in Rego (GCP) | Can a computer read a plan and reject an unsafe one? | ✅ | [Read](docs/lab-3-3.md) |
| 3.4 | Policy as code with Terraform via Conftest (AWS) | Can the same rule protect a different cloud? | ✅ | [Read](docs/lab-3-4.md) |
| 4.3 | GRC evidence pipeline (AWS + GitHub Actions) | Can checks and proof run on every change? | ✅ | [Read](docs/lab-4-3.md) |
| 4.4 | Evidence management and chain of custody (AWS) | Can anyone verify the proof was not altered? | ✅ | [Read](docs/lab-4-4.md) |
| 5.2 | AWS security services baseline | Can AWS watch the account continuously? | ✅ | [Read](docs/lab-5-2.md) |
| 5.4 | GCP security services baseline | Can Google Cloud do the same? | ⏳ | |
| 6.1 | Introduction to OSCAL | Can compliance documents be read by machines? | ✅ | [Read](docs/lab-6-1.md) |

## AWS region

Picture a building where management opens only one floor for construction work. The guides use `us-east-1`. This lab account sits under an organization whose service control policy denies resource creation outside `us-east-2`, so every AWS lab here runs in `us-east-2`.

## Toolchain

Terraform · AWS CLI v2 · Google Cloud CLI · OPA · Conftest · Cosign · compliance-trestle

## Secret scanning

Think of a doorman who checks every bag before it leaves the house. A [gitleaks](https://github.com/gitleaks/gitleaks) pre-commit hook blocks commits that contain credentials. This repo is public and stores Terraform evidence, so the check runs before every commit. Activate it once per clone:

```bash
git config core.hooksPath .githooks
```
