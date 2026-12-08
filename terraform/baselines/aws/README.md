# AWS security services baseline (Lab 5.2)

Account-level services that keep producing evidence while nobody is pushing code. Region: `us-east-2`.

| Service | What it records | NIST SP 800-53 | File |
|---|---|---|---|
| CloudTrail (multi-region, management events) | Who did what, and when | AU-2, AU-12, AU-10 (log file validation) | [`cloudtrail.tf`](cloudtrail.tf) |
| AWS Config (all supported resource types) | What each resource looked like over time | CM-2, CM-6, CM-8 | [`config.tf`](config.tf) |
| Security Hub (NIST 800-53 Rev 5 and FSBP) | Findings from automated checks | RA-5, SI-4 | [`security_hub.tf`](security_hub.tf) |

The mapping says which control each service **supports**. Turning a service on does not satisfy the control by itself: someone still has to review the records and act on the findings.

## Apply and destroy

```bash
eval "$(aws configure export-credentials --profile default --format env)"
terraform init
terraform apply
# ... capture evidence, see below ...
terraform destroy
```

These services bill while they run. Destroy the same day.

## Capture evidence

Raw findings contain the account ID and resource names, so they never enter the repository:

```bash
aws securityhub get-findings --region us-east-2 --profile default --max-results 50 > /tmp/findings.raw.json
bun ../../../scripts/redact-findings.ts /tmp/findings.raw.json ../../../evidence/lab-5-2/security-hub-findings.json
rm /tmp/findings.raw.json
```

## Differences from the course guide

- `us-east-2` instead of `us-east-1`.
- `config.tf` added: without a configuration recorder, both standards stay `INCOMPLETE`.
- Findings are filtered to an allowlist of fields before they are committed.
