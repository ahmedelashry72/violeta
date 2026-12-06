// TEST ONLY. Builds a local test config from the real wrangler.jsonc.
// It keeps the real "assets" settings (so run_worker_first is tested exactly
// as production would use it) but replaces every production identifier:
// worker name, database name/id, and removes the daily cron.
import { readFileSync, writeFileSync } from "node:fs";

const raw = readFileSync("wrangler.jsonc", "utf8").replace(/^\s*\/\/.*$/gm, "");
const cfg = JSON.parse(raw);

if (cfg.assets?.run_worker_first !== true) {
  console.error("FAIL | wrangler.jsonc: assets.run_worker_first is not true");
  process.exit(1);
}
console.log("PASS | wrangler.jsonc: assets.run_worker_first = true");

const test = {
  name: "violeta-local-test",
  main: cfg.main,
  compatibility_date: cfg.compatibility_date,
  assets: cfg.assets,
  d1_databases: [{
    binding: "DB",
    database_name: "violeta-leads-local-test",
    database_id: "00000000-0000-0000-0000-000000000000"
  }],
  vars: {
    REPORT_EMAILS: "test1@example.invalid,test2@example.invalid",
    RESEND_API_KEY: "fake-key-not-real",
    RESEND_FROM_EMAIL: "Test <test@example.invalid>"
  }
};

writeFileSync("wrangler.localtest.json", JSON.stringify(test, null, 2));
console.log("Local test config written (no production name, database, cron or secret).");
