# OSCAL (Lab 6.1)

OSCAL is NIST's machine-readable format for security controls. These two files describe what the `compliant-s3` module does, so a person (or a script) can start at a control and end at the proof.

| File | OSCAL model | What it says |
|---|---|---|
| [`components/compliant-s3.json`](components/compliant-s3.json) | Component definition | The module [`terraform/primitives/compliant-s3`](../terraform/primitives/compliant-s3) implements four NIST SP 800-53 Rev 5 controls, names the Terraform resource that does each, and links to the evidence |
| [`profiles/cge-p-minimum.json`](profiles/cge-p-minimum.json) | Profile | The four controls claimed: `sc-28`, `ac-3`, `au-3`, `cm-6`, pinned to NIST `oscal-content` tag `v1.5.0` |

## Where the evidence lives

Every requirement links to the same signed bundle, produced by [run 48114439417](https://github.com/lfkaniak/cgep-labs/actions/runs/48114439417) of the pipeline:

- the run itself,
- the [receipt](../evidence/lab-4-4/receipt.json) written at upload,
- the public Sigstore (Rekor) entry for the signature, `logIndex 4300005045`.

The S3 vault that held the bundle was **destroyed** on 2026-12-09, so the links are public ones. The bundle itself is verified offline: its SHA-256 is in each requirement as `evidence-sha256`.

## Check the links

OSCAL does not check that a link resolves. This does:

```bash
bun scripts/check-oscal-evidence.ts oscal/components/compliant-s3.json
```

Last result: [`evidence/lab-6-1/evidence-links-check.txt`](../evidence/lab-6-1/evidence-links-check.txt). The explanation of the lab is in [`docs/lab-6-1.md`](../docs/lab-6-1.md).
