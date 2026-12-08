**English (US)** · [Português (Brasil)](lab-2-3.pt-BR.md)

# Lab 2.3: A storage box that is safe from day one (AWS S3)

> Written with the Feynman method: explain it simply, then check where the simple explanation breaks.

## In one sentence

I described a safe cloud storage area in a text file, and a tool built it exactly that way, with the safety settings already on.

## The everyday picture

Think of renting a storage unit. A careless rental gives you an empty room and hopes you remember to add a lock. This lab writes the order form so that every unit arrives with:

- a **lock on the contents** (encryption),
- **windows bricked up** so nobody outside can look in (public access blocked),
- a **visitor log** kept in a second, separate unit (access logging),
- **old versions kept** when something is overwritten (versioning),
- **name tags** saying who owns it and why (tags).

The order form is code. Anyone can read it, review it and order the same unit again.

## Why it matters

Many cloud data leaks start with a storage setting someone forgot. When the settings live in code, they do not depend on memory, and a reviewer can check them before anything exists.

## What was built

The code is in [`terraform/primitives/compliant-s3/`](../terraform/primitives/compliant-s3/). It creates 11 resources.

| Plain words | Technical setting | Control (NIST SP 800-53) |
|---|---|---|
| Contents are scrambled on disk | Server-side encryption, AES-256, on both buckets | SC-28, protection of information at rest |
| Nobody from the public internet gets in | Public access block with all four flags, on both buckets | AC-3, access enforcement |
| Visits are written down | Access logging from the main bucket to a log bucket | AU-3 and AU-6, audit records and their review |
| Overwritten files can be recovered | Versioning on the main bucket | CM-6, configuration settings |
| Every item says what it is | Default tags: Project, Environment, ManagedBy, ComplianceScope | CM-6, configuration settings |

## How it works, step by step

1. **Write** the desired result in Terraform files. Terraform is a tool that turns text descriptions into real cloud resources.
2. **Preview** with `terraform plan`. It lists what would be created, before anything is created.
3. **Create** with `terraform apply`.
4. **Check** the real settings by asking AWS directly.
5. **Save proof** of the plan and of the final state.
6. **Remove** everything with `terraform destroy`, so nothing stays running.

## How we know it works

- [`evidence/lab-2-3/plan.json`](../evidence/lab-2-3/plan.json): what Terraform said it would create.
- [`evidence/lab-2-3/state.json`](../evidence/lab-2-3/state.json): what Terraform recorded after creating it.
- The five controls were also checked against AWS with the command-line tool before the resources were removed.

## Where the simple explanation breaks

- The live checks against AWS were not saved as files. The saved proof is Terraform's own record.
- Logging was switched on, but the arrival of actual log entries was not checked.
- Versioning is on the main bucket only, not on the log bucket.
- AES-256 here uses keys managed by AWS. Keys managed by the customer are a later step.
- The lab guide uses region `us-east-1`. This account only allows `us-east-2`, so that is where it ran.

## Words used

| Word | Meaning |
|---|---|
| Amazon Web Services (AWS) | A cloud provider: computers and storage rented over the internet |
| Simple Storage Service (S3) | The AWS file storage service |
| Bucket | A storage container in S3 |
| Encryption | Scrambling data so only holders of the key can read it |
| Control | A safety rule an organization commits to follow |
| NIST SP 800-53 | A public catalog of security controls from the US National Institute of Standards and Technology |
| Infrastructure as code | Describing servers and storage in text files instead of clicking through screens |

## Try it yourself

```bash
cd terraform/primitives/compliant-s3
terraform init
terraform plan -out=tfplan -var=project_name=cgep-lab -var=environment=dev
terraform apply tfplan
# when done: empty the buckets, then
terraform destroy -var=project_name=cgep-lab -var=environment=dev
```
