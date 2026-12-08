**English (US)** · [Português (Brasil)](lab-3-4.pt-BR.md)

# Lab 3.4: Same rule, another cloud, and a gate that says stop (AWS)

> Written with the Feynman method: explain it simply, then check where the simple explanation breaks.

## In one sentence

I translated the three safety rules to Amazon's cloud and built a gate that stops a change when one of them is broken.

## The everyday picture

A traffic law says "do not run the red light". The law is the same in every country, but an officer who only knows what **their** country's traffic lights look like will see nothing wrong abroad, and will happily wave everyone through.

That is what happens first in this lab: the Google rules look at an Amazon blueprint, find nothing they recognize, and **approve it**. So each rule gets an Amazon version with the same control number, and a gate at the door uses them.

## Why it matters

"Passed" can mean two very different things: "checked and fine" or "did not check anything". A team that cannot tell them apart believes it is protected when it is not.

## What was built

| Plain words | Rule on AWS | Control (NIST SP 800-53) | File |
|---|---|---|---|
| Contents are scrambled | Every bucket has an encryption setting attached to it | SC-28, protection of information at rest | [`sc28_encryption_aws.rego`](../policies/sc28_encryption_aws.rego) |
| The public stays out | Every bucket has a public access block with all four flags on | AC-3, access enforcement | [`ac3_no_public_aws.rego`](../policies/ac3_no_public_aws.rego) |
| Everything is labeled | Four required tags are present | CM-6, configuration settings | [`cm6_required_tags_aws.rego`](../policies/cm6_required_tags_aws.rego) |
| The doorman | One script that runs the three and fails if any fails | | [`policy-gate.sh`](../scripts/policy-gate.sh) |

## How it works, step by step

```
Terraform code ──> saved plan ──> plan.json ──> Conftest runs the rules ──> PASS (exit 0) or FAIL (exit 1)
```

1. Terraform describes what it **would** create. Nothing is created.
2. The gate turns that plan into a data file.
3. Conftest runs each Amazon rule against it and saves the results.
4. If any rule reports a problem, the script ends with an error code. In an automated pipeline, that is what blocks a change.

## Part 1: what the lab asks for

| Lab requirement | Result | Evidence |
|---|---|---|
| Show that Google rules check nothing on an Amazon plan | ✅ All pass without looking at any Amazon resource | [`gcp-rules-on-aws-plan.txt`](../evidence/lab-3-4/gcp-rules-on-aws-plan.txt) |
| Google and Amazon versions of the three controls | ✅ Six files, three control numbers | [`policies/`](../policies/) |
| A gate script, committed and executable | ✅ Done | [`policy-gate.sh`](../scripts/policy-gate.sh) |
| The safe plan passes (exit code 0) | ✅ No findings | [`conftest-pass.json`](../evidence/lab-3-4/conftest-pass.json) |
| A broken copy fails (exit code 1) with an SC-28 finding | ✅ One finding, naming the bucket and the fix | [`conftest-fail.json`](../evidence/lab-3-4/conftest-fail.json) |
| The policy list says which file is for which cloud | ✅ Done | [`policies/README.md`](../policies/README.md) |

Run on 2026-12-08. The plan used the code from [Lab 2.3](lab-2-3.md). The broken copy was made in a temporary folder; in the saved result, that folder's path was replaced with `<temporary-broken-copy>`.

## Part 2: additional points of attention (extra, beyond the lab)

The lab does **not** ask for this. I added it to learn when the gate answers for the wrong reason.

| Area | What happens | Examples |
|---|---|---|
| 🔴 Silent pass | The gate approves without having checked | a plan with no resources; the Amazon rules missing from the folder; code made unsafe after the plan was saved |
| 🔴 Modules | A completely unprotected bucket inside a module passes | the encryption and public access rules only look at the top level |
| 🔴 Repeated resources | With `count`, one encrypted bucket is enough to satisfy SC-28 for both | two buckets, only the first protected |
| 🟠 Shallow checks | Presence is checked, content is not | all four tags with empty text; resource types not listed, such as message queues |
| 🟡 False alarms | Correct setups are blocked | two buckets with `count`, both fully protected, are reported by AC-3 |
| 🟡 Misleading message | The finding points at the wrong thing | with two empty tags, it names the two that are correct as missing |
| 🟡 Evidence | Each run overwrites the previous results | the output folder is fixed inside the script |

**How this was checked.** [`scripts/probe-lab-3-4.ts`](../scripts/probe-lab-3-4.ts) builds small examples, creates real Terraform plans with placeholder credentials and runs the gate. Its output is [`gap-probes.txt`](../evidence/lab-3-4/gap-probes.txt). The overwritten results come from reading the script. No resource was created, so how AWS itself would react was not tested. The list is **not exhaustive**.

The rules and the gate are kept exactly as the lab provides them.

## Words used

| Word | Meaning |
|---|---|
| Amazon Web Services (AWS) | Amazon's cloud service |
| Google Cloud Platform (GCP) | Google's cloud service |
| Policy as code | Writing a rule as a program that checks automatically |
| Conftest | A tool that runs Rego rules against data files and returns pass or fail |
| Gate | A step that stops the process when a check fails |
| Exit code | The number a program returns: 0 means success |
| Fail closed | When in doubt, block. The opposite is to fail open |
| Module | A reusable package of Terraform code |
| `count` | A Terraform instruction to create several copies of the same resource |

## Try it yourself

```bash
# needs AWS credentials; creates nothing
cd terraform/primitives/compliant-s3
terraform init
terraform plan -out=tfplan -var=project_name=cgep-lab -var=environment=dev
cd ../../..
bash scripts/policy-gate.sh --workspace terraform/primitives/compliant-s3

# the extra checks, no AWS account needed
bun scripts/probe-lab-3-4.ts
```

The gate rewrites `evidence/lab-3-4/conftest-results.json` each time it runs.
