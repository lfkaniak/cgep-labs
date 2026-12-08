**English (US)** · [Português (Brasil)](lab-3-3.pt-BR.md)

# Lab 3.3: Teaching a computer to say no (policies in Rego, GCP)

> Written with the Feynman method: explain it simply, then check where the simple explanation breaks.

## In one sentence

I wrote three rules that read the blueprint of a system and point out what is unsafe, before anything is built.

## The everyday picture

An architect hands in a floor plan. Before construction starts, an inspector reads it with a checklist:

- Does every safe have a **lock whose key we own**?
- Is any **door open to the street**?
- Does every room have its **label**?

Here the floor plan is the Terraform plan, the checklist is a set of policies, and the inspector is a program that answers in under a second and never gets tired.

## Why it matters

A written rule in a document only works if someone reads it and remembers it. A rule written as a program runs the same way every time, and its message tells the developer what to fix.

## What was built

| Plain words | Rule | Control (NIST SP 800-53) | File |
|---|---|---|---|
| Our own key locks the contents | Every storage bucket uses a customer-managed encryption key | SC-28, protection of information at rest | [`sc28_encryption.rego`](../policies/sc28_encryption.rego) |
| No door to the street | Buckets are not public, and firewalls do not open ports 22 or 3389 to everyone | AC-3, access enforcement | [`ac3_no_public.rego`](../policies/ac3_no_public.rego) |
| Everything is labeled | Four required labels are present | CM-6, configuration settings | [`cm6_required_tags.rego`](../policies/cm6_required_tags.rego) |

The test bed in [`terraform/primitives/policy-fixture/`](../terraform/primitives/policy-fixture/) has one good bucket, three broken ones and a firewall left open. **It is only planned, never created.**

## How it works, step by step

```
Terraform files ──> terraform plan ──> plan.json ──> policies ──> list of violations (empty = pass)
```

1. Terraform writes what it **intends** to create as a data file (JSON).
2. Each rule looks through that file. In Rego, every line of a rule must be true for it to fire.
3. When it fires, it adds a message naming the resource and the control.
4. **Tests** feed each rule a good example and a bad one, to prove it stays quiet on the first and speaks up on the second.

## How we know it works

Run on 2026-12-08.

| Check | Result | File |
|---|---|---|
| Rule tests | 8 of 8 pass | [`opa-test-results.json`](../evidence/lab-3-3/opa-test-results.json) |
| Rules against the test bed | The 4 planted problems are flagged, the good bucket is silent | [`deny-results.txt`](../evidence/lab-3-3/deny-results.txt) |
| Looking for blind spots | The basic case is caught, 4 variations are missed | [`gap-probes.txt`](../evidence/lab-3-3/gap-probes.txt) |

## Where the simple explanation breaks

This is the most important section. A passing check means "my rules found nothing", not "this is safe".

**The firewall rule misses these dangerous cases** (each one was tested):

- a port **range** that includes 22, such as `20-25`;
- a rule that opens **all TCP ports** without listing any;
- the world written in **IPv6** (`::/0`);
- an open firewall created **inside a module**.

Also:

- The label rule only looks at buckets, virtual machines and disks.
- The encryption rule checks that the encryption block exists, not which key ends up in it. At planning time the key is often not known yet.
- The lab guide says that fixing the buckets empties every list. In my run, fixing the three buckets cleared SC-28 and CM-6, but the open firewall was still flagged, as it should be.
- The plan was generated **without a real Google Cloud project**: a placeholder project name and a fake access token, which is enough because nothing is read from or created in the cloud. A real plan against an existing environment could differ.

## Words used

| Word | Meaning |
|---|---|
| Policy as code | Writing a rule as a program that checks automatically |
| Open Policy Agent (OPA) | The engine that runs the rules |
| Rego | The language the rules are written in |
| Terraform plan | The list of changes Terraform would make, before making them |
| Fixture | A deliberately built example used to test something |
| Port 22 and port 3389 | The usual doors for remote administration of Linux and Windows machines |
| Google Cloud Platform (GCP) | Google's cloud service |

## Try it yourself

```bash
opa test -v policies/

cd terraform/primitives/policy-fixture
terraform init
GOOGLE_OAUTH_ACCESS_TOKEN=placeholder terraform plan -out=tfplan -var=gcp_project=cgep-lab-placeholder
terraform show -json tfplan > plan.json
cd ../../..

opa eval -d policies -i terraform/primitives/policy-fixture/plan.json data.compliance.ac3.deny --format=pretty
```
