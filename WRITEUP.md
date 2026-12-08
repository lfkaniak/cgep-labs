# Write-up

## Chain of custody (Lab 4.4)

| Property | Question it answers | Artifact that proves it | How to check |
|---|---|---|---|
| Authenticity | Did it come from who it claims? | Signature bundle with a certificate tied to this repository's `grc-gate` workflow | `cosign verify-blob` with the exact signer identity, inside [`verify-evidence.sh`](scripts/verify-evidence.sh) |
| Integrity | Has it changed? | The `.sha256` file and the signature over the bundle | Recompute the hash; see [`tamper-test.txt`](evidence/lab-4-4/tamper-test.txt) |
| Timeliness | When was it produced? | Entry in the public Rekor log | [`transparency-log.txt`](evidence/lab-4-4/transparency-log.txt) |
| Preservation | Is it still there and protected? | Object Lock retention on the vault object version | [`retention.json`](evidence/lab-4-4/retention.json) |

Limits of these claims are in part 2 of the explanation: [English (US)](docs/lab-4-4.md) · [Português (Brasil)](docs/lab-4-4.pt-BR.md).
