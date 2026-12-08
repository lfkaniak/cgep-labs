# policies

Rules that read a Terraform plan and point out what breaks a control, before anything is built.

Plain-language explanation: [English (US)](../docs/lab-3-3.md) · [Português (Brasil)](../docs/lab-3-3.pt-BR.md)

| File | Cloud | Control | Severity | How to fix a finding |
|---|---|---|---|---|
| `sc28_encryption.rego` | GCP | SC-28 | high | Add an `encryption` block that uses a key you control |
| `ac3_no_public.rego` | GCP | AC-3 | critical | Turn on uniform access and public access prevention; narrow firewall source ranges |
| `cm6_required_tags.rego` | GCP | CM-6 | medium | Add the labels `project`, `environment`, `managed_by`, `compliance_scope` |

Additional points of attention for all three rules (beyond what the lab asks) are in part 2 of the explanation page.

```bash
opa test -v policies/
```
