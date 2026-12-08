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

## Part 1: what the lab asks for

| Lab requirement | Result | Evidence |
|---|---|---|
| Three policies, each describing its control | ✅ Done | [`policies/`](../policies/) |
| A passing and a failing test for each policy | ✅ 8 of 8 tests pass | [`opa-test-results.json`](../evidence/lab-3-3/opa-test-results.json) |
| The 4 problems planted in the test bed are flagged | ✅ All 4, and the good bucket is silent | [`deny-results.txt`](../evidence/lab-3-3/deny-results.txt) |
| Step 8: fix the test bed and every list empties | ✅ After one step the guide does not mention | [`step8-fixed.txt`](../evidence/lab-3-3/step8-fixed.txt) |
| A list of the policies with control, severity and fix | ✅ Done | [`policies/README.md`](../policies/README.md) |

Run on 2026-12-08.

**About step 8.** The guide says to fix the three buckets and that every list then comes back empty. In my run the open firewall was still flagged, as it should be. All three lists emptied only after I also narrowed the firewall source (to `35.235.240.0/20`). Removing the rule would also work. The committed test bed keeps its defects on purpose, because it demonstrates detection.

**How I ran it.** The plan was generated without a real Google Cloud project: a placeholder project name and a fake access token, which is enough because nothing is read from or created in the cloud. A real plan against an existing environment could differ.

## Part 2: additional points of attention (extra, beyond the lab)

The lab does **not** ask for this. I added it to learn where the rules stop. A passing check means "my rules found nothing", not "this is safe".

| Area | What happens | Examples |
|---|---|---|
| 🔴 Firewall | Unsafe openings pass | port range `20-25`; all TCP ports; protocol `all`; IPv6 `::/0`; the world split into two halves; `direction` omitted (the default is incoming); firewall inside a module; a network firewall policy rule |
| 🔴 Modules | Resources nested two modules deep are invisible to all three rules | unencrypted, public or unlabeled bucket |
| 🔴 Other paths | Access granted outside the bucket settings is not examined | a permission granting the bucket to `allUsers` |
| 🟠 Shallow checks | Presence is checked, content is not | any text as key name; empty labels; resource types not listed, such as Pub/Sub topics |
| 🟠 Silent pass | A file that is not a plan produces no finding | an empty input `{}` passes all three |
| 🟡 False alarms | Acceptable setups are flagged | a disabled firewall rule; labels applied by the provider's `default_labels` |
| 🟡 Tests | The tests do not protect everything | removing the module check from SC-28 still gives 8 of 8 |

**How this was checked.** [`scripts/probe-lab-3-3.ts`](../scripts/probe-lab-3-3.ts) feeds the rules hand-built inputs; its output is [`gap-probes.txt`](../evidence/lab-3-3/gap-probes.txt). The omitted `direction` and the `default_labels` cases were also confirmed with real Terraform plans. The test-removal case was run on a temporary copy. Cloud behavior itself was not tested: for example, public access prevention on a bucket may still block a public permission. The list is **not exhaustive**.

The policies are kept exactly as the lab provides them.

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
