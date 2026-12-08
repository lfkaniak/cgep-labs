# compliant-s3

Plain-language explanation: [English (US)](../../../docs/lab-2-3.md) · [Português (Brasil)](../../../docs/lab-2-3.pt-BR.md)

This module enforces SC-28, AU-3, AU-6, CM-6, AC-3 on a single S3 bucket: AES-256 server-side encryption at rest (SC-28), a full public access block with all four flags on (AC-3), server access logging to a separate, equally hardened log bucket (AU-3, AU-6), and versioning plus the four required compliance tags applied through the provider's `default_tags` (CM-6). Evidence of each control is captured as JSON in `evidence/lab-2-3/`.

Deployed in `us-east-2` rather than the guide's `us-east-1`; see the repo README for why.
