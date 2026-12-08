# policies

Rules that read a Terraform plan and point out what breaks a control, before anything is built.

Plain-language explanations:

- GCP rules: [English (US)](../docs/lab-3-3.md) · [Português (Brasil)](../docs/lab-3-3.pt-BR.md)

- AWS rules and gate: [English (US)](../docs/lab-3-4.md) · [Português (Brasil)](../docs/lab-3-4.pt-BR.md)

| File | Cloud | Control | Severity | How to fix a finding |
|---|---|---|---|---|
| `sc28_encryption.rego` | GCP | SC-28 | high | Add an `encryption` block that uses a key you control |
| `ac3_no_public.rego` | GCP | AC-3 | critical | Turn on uniform access and public access prevention; narrow firewall source ranges |
| `cm6_required_tags.rego` | GCP | CM-6 | medium | Add the labels `project`, `environment`, `managed_by`, `compliance_scope` |
| `sc28_encryption_aws.rego` | AWS | SC-28 | high | Add an encryption configuration that references the bucket |
| `ac3_no_public_aws.rego` | AWS | AC-3 | critical | Add a public access block with all four flags `true` |
| `cm6_required_tags_aws.rego` | AWS | CM-6 | medium | Add the tags `Project`, `Environment`, `ManagedBy`, `ComplianceScope` |

Additional points of attention for all three rules (beyond what the lab asks) are in part 2 of each explanation page.

```bash
opa test -v policies/

# AWS gate (needs a saved tfplan in the workspace)
bash scripts/policy-gate.sh --workspace terraform/primitives/compliant-s3
```
