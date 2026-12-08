#!/usr/bin/env bun
// Extra checks beyond Lab 3.3: where do the three policies stay silent, or complain without reason?
// Run from the repository root: bun scripts/probe-lab-3-3.ts

type Res = { address: string; type: string; values: Record<string, unknown> };

const res = (type: string, values: Record<string, unknown>): Res => ({ address: `${type}.probe`, type, values });
const root = (...resources: Res[]) => ({ planned_values: { root_module: { resources } } });
const inModule = (r: Res) => ({ planned_values: { root_module: { child_modules: [{ resources: [r] }] } } });
const twoDeep = (r: Res) => ({ planned_values: { root_module: { child_modules: [{ child_modules: [{ resources: [r] }] }] } } });

const labels = { project: "p", environment: "dev", managed_by: "terraform", compliance_scope: "cge-p-lab" };
const goodBucket = {
  encryption: [{ default_kms_key_name: "projects/p/locations/l/keyRings/r/cryptoKeys/k" }],
  uniform_bucket_level_access: true,
  public_access_prevention: "enforced",
  labels,
};
const bucket = (over: Record<string, unknown> = {}) => res("google_storage_bucket", { ...goodBucket, ...over });
const firewall = (over: Record<string, unknown> = {}) =>
  res("google_compute_firewall", { direction: "INGRESS", source_ranges: ["0.0.0.0/0"], allow: [{ protocol: "tcp", ports: ["22"] }], ...over });

// expect: "flag" = the input is unsafe and should be reported; "quiet" = the input is acceptable
const probes: { control: "sc28" | "ac3" | "cm6"; name: string; expect: "flag" | "quiet"; input: object }[] = [
  { control: "sc28", name: "control: bucket without encryption", expect: "flag", input: root(bucket({ encryption: [] })) },
  { control: "ac3", name: "control: SSH open to the world", expect: "flag", input: root(firewall()) },
  { control: "cm6", name: "control: bucket without labels", expect: "flag", input: root(bucket({ labels: undefined })) },
  { control: "sc28", name: "control: unencrypted bucket one module deep", expect: "flag", input: inModule(bucket({ encryption: [] })) },

  { control: "sc28", name: "key name is arbitrary text", expect: "flag", input: root(bucket({ encryption: [{ default_kms_key_name: "not-a-key" }] })) },
  { control: "sc28", name: "unencrypted bucket two modules deep", expect: "flag", input: twoDeep(bucket({ encryption: [] })) },

  { control: "ac3", name: "public bucket two modules deep", expect: "flag", input: twoDeep(bucket({ public_access_prevention: "inherited" })) },
  { control: "ac3", name: "IAM grants a bucket to allUsers", expect: "flag", input: root(res("google_storage_bucket_iam_member", { member: "allUsers", role: "roles/storage.objectViewer" })) },
  { control: "ac3", name: "port range 20-25", expect: "flag", input: root(firewall({ allow: [{ protocol: "tcp", ports: ["20-25"] }] })) },
  { control: "ac3", name: "all TCP ports (none listed)", expect: "flag", input: root(firewall({ allow: [{ protocol: "tcp" }] })) },
  { control: "ac3", name: "protocol 'all'", expect: "flag", input: root(firewall({ allow: [{ protocol: "all" }] })) },
  { control: "ac3", name: "world in IPv6 (::/0)", expect: "flag", input: root(firewall({ source_ranges: ["::/0"] })) },
  { control: "ac3", name: "world split into two halves", expect: "flag", input: root(firewall({ source_ranges: ["0.0.0.0/1", "128.0.0.0/1"] })) },
  { control: "ac3", name: "'direction' omitted (default is ingress)", expect: "flag", input: root(firewall({ direction: undefined })) },
  { control: "ac3", name: "open firewall inside a module", expect: "flag", input: inModule(firewall()) },
  { control: "ac3", name: "same opening via a network firewall policy rule", expect: "flag", input: root(res("google_compute_network_firewall_policy_rule", { direction: "INGRESS", action: "allow", match: [{ src_ip_ranges: ["0.0.0.0/0"] }] })) },
  { control: "ac3", name: "disabled firewall rule", expect: "quiet", input: root(firewall({ disabled: true })) },

  { control: "cm6", name: "labels present but empty", expect: "flag", input: root(bucket({ labels: { project: "", environment: "", managed_by: "", compliance_scope: "" } })) },
  { control: "cm6", name: "unlabeled Pub/Sub topic (type not listed)", expect: "flag", input: root(res("google_pubsub_topic", {})) },
  { control: "cm6", name: "unlabeled bucket two modules deep", expect: "flag", input: twoDeep(bucket({ labels: undefined })) },

  { control: "sc28", name: "input is not a plan at all ({})", expect: "flag", input: {} },
  { control: "ac3", name: "input is not a plan at all ({})", expect: "flag", input: {} },
  { control: "cm6", name: "input is not a plan at all ({})", expect: "flag", input: {} },
];

for (const p of probes) {
  const run = Bun.spawnSync(["opa", "eval", "-d", "policies", "-I", "--format=json", `data.compliance.${p.control}.deny`], {
    stdin: Buffer.from(JSON.stringify(p.input)),
  });
  if (run.exitCode !== 0) throw new Error(run.stdout.toString() + run.stderr.toString());
  const flagged = JSON.parse(run.stdout.toString()).result[0].expressions[0].value.length > 0;
  const verdict =
    p.expect === "flag" ? (flagged ? "CAUGHT     " : "MISSED     ") : flagged ? "FALSE ALARM" : "QUIET      ";
  console.log(`${verdict} ${p.control.padEnd(4)} ${p.name}`);
}
