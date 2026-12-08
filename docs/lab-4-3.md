**English (US)** · [Português (Brasil)](lab-4-3.pt-BR.md)

# Lab 4.3: The doorman moves to GitHub (evidence pipeline)

> Written with the Feynman method: explain it simply, then check where the simple explanation breaks.

## In one sentence

The safety check that ran on my laptop now runs by itself on GitHub for every proposed change, blocks the unsafe one and keeps a record of each run.

## The everyday picture

A rule that each person checks at home depends on goodwill. Put a doorman at the only entrance and everyone passes through him, and he writes down who came, what they carried and what he decided.

For the doorman to look inside the building, he needs a badge. A copy of the master key left in a drawer would be dangerous. Instead, he receives a **visitor badge that expires**, only after proving he really is the doorman of **this** building. In this version, the badge opens **no door at all**: it only proves who he is.

## Why it matters

A check people can skip is advice. A check that runs on every change, blocks the merge and leaves a record is a control, and the record is ready when an auditor asks.

## What was built

| Plain words | Technical piece | File |
|---|---|---|
| The doorman | GitHub Actions workflow | [`grc-gate.yml`](../.github/workflows/grc-gate.yml) |
| The badge office | OpenID Connect (OIDC) provider and a role in AWS | [`oidc-trust/main.tf`](../terraform/primitives/oidc-trust/main.tf) |
| An accepted exception, written down | One scanner check excluded until the encryption key lab | [`config.yml`](../terraform/primitives/compliant-s3/.tfsec/config.yml) |

## How it works, step by step

```
Pull request ──> GitHub proves its identity to AWS ──> terraform plan ──> policy gate + scanner ──> evidence file + comment
```

1. Someone proposes a change (a pull request).
2. GitHub gets temporary AWS credentials. No password or key is stored.
3. Terraform plans what would be created. Nothing is created.
4. The rules from [Lab 3.4](lab-3-4.md) and the `tfsec` scanner check the plan and the code.
5. The results are saved as an evidence file, even when the check fails.
6. If a check fails, the change cannot be merged through the normal path.

## Part 1: what the lab asks for

| Lab requirement | Result | Evidence |
|---|---|---|
| Terraform that creates the identity provider and the role | ✅ 2 resources | [`oidc-trust/`](../terraform/primitives/oidc-trust/) |
| The workflow committed | ✅ Done | [`grc-gate.yml`](../.github/workflows/grc-gate.yml) |
| Scanner exception with its reason | ✅ Done | [`config.yml`](../terraform/primitives/compliant-s3/.tfsec/config.yml) |
| The role identification stored in the repository | ✅ As a secret | repository settings |
| One passing pull request | ✅ [PR #1](https://github.com/lfkaniak/cgep-labs/pull/1), merged | [`runs.txt`](../evidence/lab-4-3/runs.txt) |
| One failing pull request | ✅ [PR #2](https://github.com/lfkaniak/cgep-labs/pull/2), blocked on AC-3 and closed | [`red-conftest-results.json`](../evidence/lab-4-3/red-conftest-results.json) |
| Evidence attached to each run | ✅ Plan, policy results and scanner report | [`evidence/lab-4-3/`](../evidence/lab-4-3/) |

Run on 2026-12-08.

### Where I departed from the guide, and why

| Guide | Here | Reason |
|---|---|---|
| Role with `ReadOnlyAccess` | **No permission policy** | The pipeline only plans from an empty state, and the passing run shows it needs none |
| Trust with wildcards, any branch | Exactly two subjects (pull requests and `main`), with the repository's permanent IDs | Smaller door; a reused name cannot match |
| Role ARN as a visible variable | Secret, with the account ID masked | This repository is public |
| Actions pinned by version tag | Pinned by commit, tools verified by checksum | Protects against a changed download |
| Third-party comment action | GitHub's own command line tool | One less outside dependency |
| Region `us-east-1`, older tool versions | `us-east-2`, Terraform 1.16.5, Conftest 0.71.0 | Account restriction; same versions as the local evidence |

Also added: `main` now requires the check to pass, and workflows from outside contributors need approval.

## Part 2: additional points of attention (extra, beyond the lab)

| Area | What happens | How I know |
|---|---|---|
| 🔴 The judged writes the law | A pull request can change the rules, the exceptions or the workflow that judge it | The workflow reads them from the proposed change; not tested with a hostile pull request |
| 🔴 Narrow view | Only `compliant-s3` is checked. PR #1 added an AWS role and no rule looked at it | The workflow's working folder |
| 🟠 Owner bypass | The repository owner can still push straight to `main` without the check | Branch protection set with `enforce_admins=false`, on purpose |
| 🟠 Inherited blind spots | Everything listed in [Lab 3.4](lab-3-4.md) applies here too | Same rules |
| 🟡 Evidence expires | Run artifacts are deleted after 90 days and are not signed | Workflow setting; Lab 4.4 addresses signing and storage |
| 🟡 What stays public | Logs show the role's internal identifier. The account ID did not appear in logs or artifacts of these two runs | Searched both runs |

The identity provider and the role **remain** in the AWS account. To remove them: `terraform destroy` in `terraform/primitives/oidc-trust/`, using the local state file, which is never published.

## Words used

| Word | Meaning |
|---|---|
| Pull request | A proposed change that others can review before it enters |
| Merge | Accepting the change into the main version |
| GitHub Actions | GitHub's service that runs automated steps |
| OpenID Connect (OIDC) | A standard for one service to prove its identity to another |
| Role | An identity in AWS that can be temporarily assumed |
| Secret | A value stored by GitHub and hidden from logs |
| ARN (Amazon Resource Name) | The full address of an item in AWS, which includes the account number |
| `tfsec` | A scanner that looks for risky settings in Terraform code |
| Branch protection | Rules about what may enter a branch |

## Try it yourself

Open a pull request against `main` that changes `terraform/primitives/compliant-s3/` and follow the **grc-gate** run in the Actions tab.
