# cgep-labs

Lab work for the **Certified GRC Engineering Professional (CGEP)** program by the [GRC Engineering Club](https://github.com/GRCEngClub/cgep-labs).

Compliance as code: infrastructure built with Terraform, controls enforced with policy as code (OPA/Rego, Conftest), and evidence captured, signed and kept with chain of custody.

## Layout

```
terraform/primitives/   Standalone units deployed directly
terraform/modules/      Reusable compliance modules
scripts/                Shared scripts
evidence/lab-X-Y/       Captured proof, one folder per lab
```

Code and evidence are kept apart on purpose: a reviewer finds every artifact for a lab in `evidence/lab-X-Y/`.

## Labs

| Lab | Topic | Status |
|-----|-------|--------|
| 2.3 | First compliant resource (AWS S3) | ✅ |
| 2.4 | Terraform modules for compliance (GCP) | ⏳ |
| 2.5 | IaC as compliance evidence (AWS) | ⏳ |
| 3.3 | Compliance policies in Rego (GCP) | ⏳ |
| 3.4 | Policy as code with Terraform via Conftest (AWS) | ⏳ |
| 4.3 | GRC evidence pipeline (AWS + GitHub Actions) | ⏳ |
| 4.4 | Evidence management and chain of custody (AWS) | ⏳ |
| 5.2 | AWS security services baseline | ⏳ |
| 5.4 | GCP security services baseline | ⏳ |
| 6.1 | Introduction to OSCAL | ⏳ |

## AWS region

The guides use `us-east-1`. This lab account sits under an AWS-managed organization whose service control policy denies resource creation outside `us-east-2`, so every AWS lab here runs in `us-east-2`.

## Toolchain

Terraform · AWS CLI v2 · Google Cloud CLI · OPA · Conftest · Cosign

## Secret scanning

A [gitleaks](https://github.com/gitleaks/gitleaks) pre-commit hook blocks commits that contain credentials. This repo is public and stores Terraform evidence, so the check runs before every commit. Activate it once per clone:

```bash
git config core.hooksPath .githooks
```
