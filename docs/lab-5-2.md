**English (US)** · [Português (Brasil)](lab-5-2.pt-BR.md)

# Lab 5.2: An account that reports on itself

> Written with the Feynman method: explain it simply, then check where the simple explanation breaks.

## In one sentence

Three AWS services now record who did what, how each resource was configured and what falls short of the standard, even while nobody is pushing code.

## The everyday picture

Think of an apartment building:

- The **lobby camera** records who came in and what they did (CloudTrail).
- The **photo album of the apartments** shows what each one looked like on each date (AWS Config).
- The **inspector** compares everything with a list of requirements and writes down what failed (Security Hub).

The camera also seals its recordings every hour, so tampering can be noticed.

## Why it matters

Earlier labs check changes **before** they happen. Someone who changes something directly in the console walks around that check. Here the account is watched continuously, and the result comes out in a form an auditor can read.

## What was built

| Plain words | Technical piece | File |
|---|---|---|
| Camera | Multi-region CloudTrail with log file validation | [`cloudtrail.tf`](../terraform/baselines/aws/cloudtrail.tf) |
| Album | AWS Config recording all supported resource types | [`config.tf`](../terraform/baselines/aws/config.tf) |
| Inspector | Security Hub with NIST 800-53 Rev 5 and AWS Foundational Security Best Practices (FSBP) | [`security_hub.tf`](../terraform/baselines/aws/security_hub.tf) |
| Black marker | A filter that publishes only a closed list of fields | [`redact-findings.ts`](../scripts/redact-findings.ts) |

## How it works

```
Account actions ──> CloudTrail ──> log bucket + signed hourly digest
Resources       ──> AWS Config ──> Security Hub ──> findings ──> filter ──> evidence
```

## Part 1: what the lab asks for

| Lab requirement | Result | Evidence |
|---|---|---|
| Trail is logging | ✅ `IsLogging: true` | [`verification.txt`](../evidence/lab-5-2/verification.txt) |
| Security Hub enabled with both standards | ✅ Both `READY` | [`verification.txt`](../evidence/lab-5-2/verification.txt) |
| At least one finding within 30 minutes | ✅ 35 findings: 22 failed, 13 passed | [`findings-summary.json`](../evidence/lab-5-2/findings-summary.json) |
| Findings file captured | ✅ Filtered before entering the repository | [`security-hub-findings.json`](../evidence/lab-5-2/security-hub-findings.json) |
| Services mapped to controls | ✅ Done | [`README.md`](../terraform/baselines/aws/README.md) |
| Stop what bills | ✅ Security Hub and Config destroyed the same day; CloudTrail after the validation | [`teardown.txt`](../evidence/lab-5-2/teardown.txt) |
| Log integrity (AU-10) | ✅ `validate-logs`: 2 of 2 digests and 12 of 12 log files valid, over the first hour | [`log-validation.txt`](../evidence/lab-5-2/log-validation.txt) |

Run on 2026-12-08.

### Where I departed from the guide, and why

| Guide | Here | Reason |
|---|---|---|
| Region `us-east-1` | `us-east-2` | The organization policy only allows that region for these services |
| Config optional, no code given | `config.tf` written and applied | Without it both standards stayed `INCOMPLETE` with reason `NO_AVAILABLE_CONFIGURATION_RECORDER` |
| Commit the raw `get-findings` output | Commit selected fields only | The raw output carries the account number and resource addresses |

## Part 2: additional points of attention (extra, beyond the lab)

| Area | What happens | How I know |
|---|---|---|
| 🔴 **The account type can block the lab** | On an account created through AWS's simplified sign-up, on the free plan, Security Hub and GuardDuty are denied by policies that AWS manages and the customer cannot edit | Denied calls, policy simulator and [AWS documentation](https://docs.aws.amazon.com/accounts/latest/reference/supported-services-sign-up-new.html) |
| 🔴 **Unblocking cannot be undone** | It took moving to the paid plan and then [activating advanced features](https://docs.aws.amazon.com/accounts/latest/reference/activate-advanced-features.html). Both steps are irreversible, and the second removes the spend limit. A budget alert warns but does not block | Documentation and execution |
| 🟠 The region lock stays | After unblocking, the other regions tested were still denied | Policy simulator |
| 🟠 Config is not optional in practice | The guide treats it as optional, but without it the standards never become ready | Standard status |
| 🟠 Standard status did not refresh in time on its own | About 9 minutes after Config was on, they were still `INCOMPLETE`. Resubscribing fixed it right away. I do not know whether waiting would have been enough | `terraform apply -replace` |
| 🟠 The picture is partial | 35 findings covering 31 controls, about 20 minutes after the standards were ready. The NIST standard has many more checks; this is not a full assessment of the account | [`findings-summary.json`](../evidence/lab-5-2/findings-summary.json) |
| 🟠 Turning it on does not satisfy the control | The services **support** the controls. Someone still has to review records and act on findings | Reading the controls |
| 🟡 Multi-region | AWS accepted the multi-region trail, but I did not test whether events from other regions arrive | Not tested |
| 🟡 The logs are not immutable | The lab log bucket has no Object Lock and allows forced removal. Validation **detects** changes, it does not prevent them | Reading the code |
| 🟡 Real cost unknown | Billing data arrives late and was not checked | |

## Words used

| Word | Meaning |
|---|---|
| CloudTrail | Record of actions taken in the account |
| Digest | Signed file listing the fingerprints of the logs of a period |
| AWS Config | History of how each resource was configured |
| Security Hub | Gathers automated checks and their results |
| Finding | The result of one check on one resource |
| SCP | Organization policy limiting what an account can do |
| NIST 800-53 | US government catalog of security controls |

## Try it yourself

```bash
cd terraform/baselines/aws
terraform init && terraform apply     # billed while running
terraform destroy                     # destroy the same day
```
