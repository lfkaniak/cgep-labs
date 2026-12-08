#!/usr/bin/env bun
// Extra checks beyond Lab 3.4: when does the policy gate say PASS or FAIL for the wrong reason?
// Real Terraform plans, placeholder AWS credentials (nothing is read from or created in the cloud).
// Run from the repository root: bun scripts/probe-lab-3-4.ts

import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const repo = resolve(".");
const work = mkdtempSync(join(tmpdir(), "probe34-"));
const cache = join(work, "plugin-cache");
mkdirSync(cache);

const header = `
terraform {
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.0" }
  }
}
provider "aws" {
  region                      = "us-east-2"
  access_key                  = "placeholder"
  secret_key                  = "placeholder"
  skip_credentials_validation = true
  skip_requesting_account_id  = true
  skip_metadata_api_check     = true
  default_tags {
    tags = { Project = "p", Environment = "dev", ManagedBy = "terraform", ComplianceScope = "cge-p-lab" }
  }
}
`;

const bare = (name = "b") => `resource "aws_s3_bucket" "${name}" { bucket = "probe-${name}-bucket" }\n`;
const protect = (name = "b") => `
resource "aws_s3_bucket_server_side_encryption_configuration" "${name}" {
  bucket = aws_s3_bucket.${name}.id
  rule {
    apply_server_side_encryption_by_default { sse_algorithm = "AES256" }
  }
}
resource "aws_s3_bucket_public_access_block" "${name}" {
  bucket                  = aws_s3_bucket.${name}.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
`;
const two = (protectedCount: number) => `
resource "aws_s3_bucket" "b" {
  count  = 2
  bucket = "probe-\${count.index}-bucket"
}
resource "aws_s3_bucket_server_side_encryption_configuration" "b" {
  count  = ${protectedCount}
  bucket = aws_s3_bucket.b[count.index].id
  rule {
    apply_server_side_encryption_by_default { sse_algorithm = "AES256" }
  }
}
resource "aws_s3_bucket_public_access_block" "b" {
  count                   = ${protectedCount}
  bucket                  = aws_s3_bucket.b[count.index].id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}
`;

function run(cmd: string[], cwd: string) {
  return Bun.spawnSync(cmd, { cwd, env: { ...process.env, TF_PLUGIN_CACHE_DIR: cache } });
}

function plan(dir: string) {
  for (const args of [["init", "-input=false"], ["plan", "-input=false", "-out=tfplan"]]) {
    const r = run(["terraform", ...args], dir);
    if (r.exitCode !== 0) throw new Error(`terraform ${args[0]} failed in ${dir}\n${r.stderr.toString()}`);
  }
}

function workspace(name: string, body: string, modules: Record<string, string> = {}) {
  const dir = join(work, name);
  mkdirSync(dir);
  writeFileSync(join(dir, "main.tf"), header + body);
  for (const [m, code] of Object.entries(modules)) {
    mkdirSync(join(dir, m));
    writeFileSync(join(dir, m, "main.tf"), code);
  }
  plan(dir);
  return dir;
}

// The gate writes its results relative to the current directory, so each probe runs inside its own folder.
// Returns the gate verdict plus which controls reported something, so a right answer for a wrong reason is visible.
async function gate(dir: string, policyDir = join(repo, "policies")) {
  const r = run(["bash", join(repo, "scripts/policy-gate.sh"), "--workspace", dir, "--policy", policyDir], dir);
  const results = (await Bun.file(join(dir, "evidence/lab-3-4/conftest-results.json")).json()).flat();
  const fired: string[] = results
    .filter((x: { failures?: unknown[] }) => (x.failures ?? []).length > 0)
    .map((x: { namespace: string }) => x.namespace.replace("compliance.", "").replace("_aws", ""));
  return { verdict: r.exitCode === 0 ? "PASS" : "FAIL", fired };
}

// should: the controls that ought to report. "block" means the gate must not pass, whatever the control.
async function report(name: string, should: string[] | "block", dir: string, policyDir?: string) {
  const { verdict, fired } = await gate(dir, policyDir);
  let label: string;
  if (should === "block") label = verdict === "FAIL" ? "AS EXPECTED" : "MISSED";
  else if (should.some((c) => !fired.includes(c))) label = "MISSED";
  else if (fired.some((c) => !should.includes(c))) label = "FALSE ALARM";
  else label = "AS EXPECTED";
  const want = should === "block" ? "block" : should.join("+") || "nothing";
  console.log(`${label.padEnd(11)} gate=${verdict} reported=${(fired.join("+") || "nothing").padEnd(9)} should=${want.padEnd(9)} ${name}`);
}

const four = (v: string) => `{ Project = "${v}", Environment = "${v}", ManagedBy = "${v}", ComplianceScope = "${v}" }`;

await report("control: protected bucket", [], workspace("good", bare() + protect()));
await report("control: bare bucket", ["sc28", "ac3"], workspace("bad", bare()));
await report("bare bucket inside a module", ["sc28", "ac3"], workspace("module", `module "m" { source = "./m" }\n`, { m: bare() }));
await report("2 buckets with count, only the first protected", ["sc28", "ac3"], workspace("count-half", two(1)));
await report("2 buckets with count, both protected", [], workspace("count-full", two(2)));
await report("SQS queue without the required tags (type not listed)", ["cm6"], workspace("sqs", `provider "aws" {\n  alias = "plain"\n  region = "us-east-2"\n  access_key = "placeholder"\n  secret_key = "placeholder"\n  skip_credentials_validation = true\n  skip_requesting_account_id = true\n  skip_metadata_api_check = true\n}\nresource "aws_sqs_queue" "q" {\n  provider = aws.plain\n  name = "probe"\n}\n`));
await report("all four required tags set to empty text", ["cm6"], workspace("blank-all", `resource "aws_s3_bucket" "b" {\n  bucket = "probe-blank-bucket"\n  tags = ${four("")}\n}\n` + protect()));
// Here a report is due, but the tags it names are the wrong ones: the provider sets those two.
const twoDir = workspace("blank-two", `resource "aws_s3_bucket" "b" {\n  bucket = "probe-two-bucket"\n  tags = { Project = "", Environment = "" }\n}\n` + protect());
await gate(twoDir);
const message = (await Bun.file(join(twoDir, "evidence/lab-3-4/conftest-results.json")).json()).flat().flatMap((x: { failures?: { msg: string }[] }) => x.failures ?? []).map((x: { msg: string }) => x.msg).join(" ");
const wrongTags = message.includes("ComplianceScope") && message.includes("ManagedBy") && !message.includes("Environment");
console.log(`${wrongTags ? "WRONG REASON" : "AS EXPECTED"} two tags empty: the message names ComplianceScope and ManagedBy as missing, not the two empty ones`);
await report("plan with no resources at all", "block", workspace("empty", ""));

// Stale plan: plan a safe version, then remove the protection from the code without planning again.
const stale = workspace("stale", bare() + protect());
writeFileSync(join(stale, "main.tf"), header + bare());
await report("code made unsafe after the plan was saved", "block", stale);

// Rules missing: a policy folder that only has the GCP rules, so the AWS namespaces do not exist.
const onlyGcp = join(work, "only-gcp");
mkdirSync(onlyGcp);
for (const f of ["sc28_encryption.rego", "ac3_no_public.rego", "cm6_required_tags.rego"]) {
  copyFileSync(join(repo, "policies", f), join(onlyGcp, f));
}
await report("unsafe plan, AWS rules absent from the policy folder", "block", workspace("norules", bare()), onlyGcp);

console.log(`\nTemporary files: ${work}`);
