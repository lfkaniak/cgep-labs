#!/usr/bin/env bun
// OSCAL never checks that an evidence link resolves, so a broken link is a silently useless attestation.
// This check reads a component definition and confirms, for every implemented requirement:
//   1. each evidence href answers HTTP 200;
//   2. when the link points at a Sigstore (Rekor) entry, the entry's signed hash equals the
//      "evidence-sha256" property, so the link and the claimed bundle really are the same thing.
//
// Usage: bun scripts/check-oscal-evidence.ts oscal/components/compliant-s3.json

const file = process.argv[2];
if (!file) {
  console.error("usage: bun scripts/check-oscal-evidence.ts <component-definition.json>");
  process.exit(2);
}

const doc = (await Bun.file(file).json())["component-definition"];
let failures = 0;
const checked = new Map<string, string>();

async function status(url: string): Promise<string> {
  if (checked.has(url)) return checked.get(url)!;
  let result: string;
  try {
    const res = await fetch(url, { redirect: "follow" });
    result = res.status === 200 ? "200" : `FAIL ${res.status}`;
  } catch (e) {
    result = `FAIL ${(e as Error).message}`;
  }
  checked.set(url, result);
  return result;
}

async function rekorHash(logIndex: string): Promise<string | undefined> {
  const res = await fetch(`https://rekor.sigstore.dev/api/v1/log/entries?logIndex=${logIndex}`);
  if (!res.ok) return undefined;
  const entry = Object.values((await res.json()) as Record<string, { body: string }>)[0];
  const body = JSON.parse(Buffer.from(entry.body, "base64").toString("utf8"));
  return body?.spec?.data?.hash?.value;
}

for (const component of doc.components ?? []) {
  for (const impl of component["control-implementations"] ?? []) {
    for (const req of impl["implemented-requirements"] ?? []) {
      const claimed = (req.props ?? []).find((p: { name: string }) => p.name === "evidence-sha256")?.value;
      for (const link of (req.links ?? []).filter((l: { rel: string }) => l.rel === "evidence")) {
        const s = await status(link.href);
        let note = "";
        const rekor = link.href.match(/logIndex=(\d+)/);
        if (rekor) {
          const signed = await rekorHash(rekor[1]);
          if (signed && signed === claimed) note = " | signed hash matches evidence-sha256";
          else { note = ` | HASH MISMATCH (log ${signed ?? "unavailable"} vs claim ${claimed})`; failures++; }
        }
        if (s !== "200") failures++;
        console.log(`${req["control-id"].padEnd(6)} ${s.padEnd(9)} ${link.href}${note}`);
      }
    }
  }
}
console.log(failures === 0 ? "\nALL EVIDENCE LINKS RESOLVE" : `\n${failures} PROBLEM(S)`);
process.exit(failures === 0 ? 0 : 1);
