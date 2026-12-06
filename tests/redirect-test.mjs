// TEST ONLY. Sends requests to the Worker running locally in workerd
// (wrangler dev, local mode). Nothing here reaches production.
const BASE = process.env.BASE || "http://127.0.0.1:8787";
const SITE = "https://violetaksa.com";
const results = [];
const check = (name, ok, info = "") => results.push({ name, ok, info });
const req = (path, opts = {}) => fetch(BASE + path, { redirect: "manual", ...opts });
const json = { "Content-Type": "application/json", Origin: SITE };

// 1) Pages: run_worker_first + 301 (index.html exists as a file, so a 301 proves the Worker ran first)
for (const p of ["/", "/interior-design-taif/?utm_source=test", "/sitemap.xml", "/worker.js"]) {
  const r = await req(p);
  const loc = r.headers.get("Location");
  check(`301 redirect ${p}`, r.status === 301 && loc === SITE + p, `${r.status} -> ${loc}`);
}

// 2) Leads API: CORS / OPTIONS
let r = await req("/api/leads", { method: "OPTIONS", headers: { Origin: SITE } });
check("OPTIONS /api/leads from violetaksa.com", r.status === 204 && r.headers.get("Access-Control-Allow-Origin") === SITE, `${r.status} ACAO=${r.headers.get("Access-Control-Allow-Origin")}`);

r = await req("/api/leads", { method: "OPTIONS", headers: { Origin: "https://not-allowed.example" } });
check("OPTIONS /api/leads from another site is refused", r.status === 403, `${r.status}`);

r = await req("/api/leads", { method: "GET" });
check("GET /api/leads is not redirected (405)", r.status === 405, `${r.status}`);

// 3) Leads API: test submission into the LOCAL test database
r = await req("/api/leads", { method: "POST", headers: json,
  body: JSON.stringify({ name: "اختبار محلي", mobile: "0500000000", service: "test", region: "test", language: "ar", lead_source: "local-test" }) });
let body = await r.json().catch(() => ({}));
check("POST /api/leads saves the test lead (201)", r.status === 201 && body.success === true, `${r.status} ${JSON.stringify(body)}`);
check("POST /api/leads CORS header", r.headers.get("Access-Control-Allow-Origin") === SITE, `${r.headers.get("Access-Control-Allow-Origin")}`);
check("Email was NOT sent (email service blocked in test)", body.email_sent === false, `email_sent=${body.email_sent}`);

r = await req("/api/leads", { method: "POST", headers: json, body: JSON.stringify({ name: "missing mobile" }) });
check("POST /api/leads without mobile is rejected (400)", r.status === 400, `${r.status}`);

// 4) Analytics API
r = await req("/api/analytics", { method: "OPTIONS", headers: { Origin: SITE } });
check("OPTIONS /api/analytics", r.status === 204, `${r.status}`);

r = await req("/api/analytics", { method: "POST", headers: json,
  body: JSON.stringify({ session_id: "local-test-session", event_name: "local_test", page: "/" }) });
check("POST /api/analytics saves the test event", r.status >= 200 && r.status < 300, `${r.status}`);

for (const x of results) console.log(`${x.ok ? "PASS" : "FAIL"} | ${x.name} | ${x.info}`);
const failed = results.filter(x => !x.ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
