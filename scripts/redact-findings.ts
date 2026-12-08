#!/usr/bin/env bun
// Turns raw Security Hub findings into a publishable evidence file.
// Allowlist, not blocklist: only the fields named below are copied, so account
// IDs, ARNs and resource names never reach the output. As a second check the
// script refuses to write if anything identifier-shaped survives.
//
// Usage: bun scripts/redact-findings.ts <raw.json> <public.json>

const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error("usage: bun scripts/redact-findings.ts <raw.json> <public.json>");
  process.exit(2);
}

type Finding = Record<string, any>;
const raw: { Findings: Finding[] } = await Bun.file(input).json();

const findings = raw.Findings.map((f) => ({
  title: f.Title,
  controlId: f.Compliance?.SecurityControlId,
  severity: f.Severity?.Label,
  complianceStatus: f.Compliance?.Status,
  relatedRequirements: f.Compliance?.RelatedRequirements,
  standards: f.Compliance?.AssociatedStandards?.map((s: Finding) => s.StandardsId),
  resourceTypes: [...new Set((f.Resources ?? []).map((r: Finding) => r.Type))],
  region: f.Region,
  recordState: f.RecordState,
  workflowStatus: f.Workflow?.Status,
  createdAt: f.CreatedAt,
  updatedAt: f.UpdatedAt,
}));

const body = JSON.stringify(
  { source: "AWS Security Hub get-findings", redaction: "allowlisted fields only", count: findings.length, findings },
  null,
  2,
);

const leaks: [string, RegExp][] = [
  ["12-digit account id", /\b\d{12}\b/],
  ["ARN with account", /arn:aws[\w-]*:[\w-]*:[\w-]*:\d/],
  ["organization id", /\bo-[a-z0-9]{10,}\b/],
  ["policy id", /\bp-[a-z0-9]{8,}\b/],
  ["email address", /[\w.+-]+@[\w-]+\.\w+/],
  ["access key id", /\b(AKIA|ASIA)[A-Z0-9]{16}\b/],
];
const hits = leaks.filter(([, re]) => re.test(body)).map(([name]) => name);
if (hits.length) {
  console.error("REFUSED, identifiers survived redaction: " + hits.join(", "));
  process.exit(1);
}

await Bun.write(output, body + "\n");
console.log(`wrote ${findings.length} findings to ${output}`);
