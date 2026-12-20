// 1.14.2: `output` sends a generation to one of your S3-compatible buckets, and `delivery` comes back.
// `npm test` compiles the sources to .test-build/ and runs this file with node:test; no network.
// Request shape mirrors api-server's output_routing (`bucket` = id or alias, `prefix` = path
// template); the response shape mirrors api_delivery's `delivery` block.
import test from "node:test";
import assert from "node:assert/strict";
import { FotoHub, ValidationError } from "../.test-build/index.js";

const JID = "5b0c9a52-5d1e-4f3e-9f3a-70d0c0a1e0b1";
const OUT = { bucket: "acme", prefix: "renders/{model}/{YYYY}-{MM}/{job_id}.{ext}" };
const DELIVERY = {
  kind: "console_bucket",
  routed_by: "request",
  destination_id: null,
  bucket: "fh-cust-9a1f7c30-acme-prod",
  region: "eu-central-1",
  keys: [`renders/seedream-5-0-260128/2026-12/${JID}.png`],
  status: "pending",
};

function make() {
  const calls = [];
  const queue = [];
  const fetch = async (url, init) => {
    const u = new URL(url);
    calls.push({ method: init.method, path: u.pathname, body: init.body ? JSON.parse(init.body) : undefined });
    const [status, payload] = queue.length ? queue.shift() : [200, {}];
    return new Response(JSON.stringify(payload), { status, headers: { "content-type": "application/json" } });
  };
  const client = new FotoHub({ apiKey: "fh_test_key", baseUrl: "https://api.test", fetch, maxRetries: 0 });
  client.sleep = async () => {};
  return { client, calls, reply: (...a) => queue.push(...a) };
}

const post = (calls, path) => {
  const c = calls.find((x) => x.method === "POST" && x.path === path);
  assert.ok(c, `no POST ${path}`);
  return c.body;
};

// [name, call, answers, path]
const CASES = [
  ["generateImage", (c, o) => c.generateImage({ prompt: "a red fox", ...o }), [[200, { images: ["u"] }]], "/v1/ai/generate/image"],
  ["generateIdaQ", (c, o) => c.generateIdaQ({ prompt: "a red fox", ...o }),
    [[202, { job_id: JID }], [200, { status: "completed", images: ["u"] }]], "/v1/ai/generate/image"],
  ["generateIdaQ2", (c, o) => c.generateIdaQ2({ prompt: "a red fox", job_id: JID, ...o }),
    [[202, { job_id: JID }], [200, { status: "completed", images: ["u"] }]], "/v1/ai/generate/image"],
  ["editImage", (c, o) => c.editImage({ image_url: "https://x.test/a.png", prompt: "blue", mode: "inpaint", ...o }),
    [[200, { images: ["u"] }]], "/v1/ai/edit/image"],
  ["generateVideo", (c, o) => c.generateVideo({ prompt: "a red fox", ...o }),
    [[200, { video_url: "u", status: "completed" }]], "/v1/ai/generate/video"],
  ["generateSeedance", (c, o) => c.generateSeedance({ prompt: "a red fox", ...o }),
    [[202, { job_id: JID, status: "queued" }], [200, { status: "completed", video_url: "u" }]], "/v1/ai/generate/video"],
  ["generateMusic", (c, o) => c.generateMusic({ prompt: "calm piano", ...o }), [[200, { audio_url: "u" }]], "/v1/ai/generate/music"],
  ["generateSfx", (c, o) => c.generateSfx({ prompt: "door slam", ...o }), [[200, { audio_url: "u" }]], "/v1/ai/generate/sfx"],
  ["generateSpeech", (c, o) => c.generateSpeech({ text: "Dzień dobry", ...o }), [[200, { audio_url: "u" }]], "/v1/ai/generate/speech"],
  ["tryOn", (c, o) => c.tryOn({ personImageUrl: "https://x.test/p.png", garmentImageUrl: "https://x.test/g.png", ...o }),
    [[202, { job_id: JID, status: "processing" }]], "/v1/ai/tryon"],
];

for (const [name, call, answers, path] of CASES) {
  test(`${name}: output is sent as the body field`, async () => {
    const t = make();
    t.reply(...answers);
    await call(t.client, { output: OUT });
    assert.deepEqual(post(t.calls, path).output, OUT);
  });

  test(`${name}: no output, no field`, async () => {
    const t = make();
    t.reply(...answers);
    await call(t.client, {});
    assert.equal("output" in post(t.calls, path), false);
  });
}

test("a bare string is the bucket; unset optionals are dropped; unknown keys pass through", async () => {
  const t = make();
  t.reply([200, { images: ["u"] }], [200, { images: ["u"] }]);
  await t.client.generateImage({ prompt: "x", output: "9a1f7c30-4b2e-4d81-9f65-c2e08d7a1b34" });
  assert.deepEqual(t.calls[0].body.output, { bucket: "9a1f7c30-4b2e-4d81-9f65-c2e08d7a1b34" });
  await t.client.generateImage({ prompt: "x", output: { bucket: " acme ", prefix: undefined, future: 1 } });
  assert.deepEqual(t.calls[1].body.output, { bucket: "acme", future: 1 });
});

for (const bad of [{}, { bucket: "" }, { bucket: "  " }, { prefix: "a/" }, { bucket: 7 }, { bucket: "acme", prefix: 3 }, "", 42]) {
  test(`an output without a bucket is refused before any request: ${JSON.stringify(bad)}`, async () => {
    // The API ignores an `output` it cannot use and keeps the file in FOTOhub storage,
    // so a typo would otherwise cost a paid generation that never reaches the bucket.
    const t = make();
    await assert.rejects(t.client.generateImage({ prompt: "x", output: bad }), ValidationError);
    assert.equal(t.calls.length, 0);
  });
}

test("delivery from a synchronous route comes back untouched", async () => {
  const t = make();
  t.reply([200, { images: ["u"], delivery: DELIVERY }]);
  const r = await t.client.generateImage({ prompt: "x", output: OUT });
  assert.deepEqual(r.delivery, DELIVERY);
});

test("IDA Q and IDA Q Image 2 results carry delivery from the completing poll", async () => {
  const t = make();
  t.reply([202, { job_id: JID }], [200, { status: "completed", images: ["u"], delivery: DELIVERY }]);
  assert.deepEqual((await t.client.generateIdaQ({ prompt: "x", output: OUT })).delivery, DELIVERY);
  t.reply([202, { job_id: JID }], [200, { status: "completed", images: ["u"], delivery: DELIVERY }]);
  assert.deepEqual((await t.client.generateIdaQ2({ prompt: "x", job_id: JID, output: OUT })).delivery, DELIVERY);
  t.reply([202, { job_id: JID }], [200, { status: "completed", images: ["u"] }]);
  assert.equal("delivery" in (await t.client.generateIdaQ({ prompt: "x" })), false);
});

test("a failed delivery on a video poll is data, not an exception", async () => {
  const t = make();
  const failed = { ...DELIVERY, status: "failed", error_code: "bucket_quota_exceeded", refunded: true };
  t.reply([200, { job_id: JID, status: "processing" }], [200, { status: "completed", video_url: "u", delivery: failed }]);
  const r = await t.client.generateVideo({ prompt: "x", model: "wan-2-6", output: OUT, pollInterval: 1 });
  assert.equal(r.video_url, "u");
  assert.equal(r.delivery.status, "failed");
  assert.equal(r.delivery.error_code, "bucket_quota_exceeded");
});

// ── contract-final shape (KONTRAKT 2026-12-20 §4): delivery id, attempts, GET /v1/deliveries/{id} ──
const DID = "0b6f2d1e-7c1a-4e55-9d0c-3a8f1b2c4d5e";
const RECORD = {
  ...DELIVERY, id: DID, job_id: JID, status: "failed", error_code: "bucket_quota_exceeded",
  error: "The bucket quota is full.", refunded: true, attempts: 1,
  created_at: "2026-12-20T10:00:00Z", updated_at: "2026-12-20T10:00:03Z",
  result_urls: ["https://s1.fotohub.app/storage/v1/object/sign/api-generations/x.png?token=t"],
};

test("getDelivery reads GET /v1/deliveries/{id} and unwraps the delivery", async () => {
  const t = make();
  t.reply([200, { delivery: RECORD }]);
  const d = await t.client.getDelivery(DID);
  assert.equal(t.calls[0].method, "GET");
  assert.equal(t.calls[0].path, `/v1/deliveries/${DID}`);
  assert.equal(d.status, "failed");
  assert.equal(d.refunded, true);
  assert.equal(d.result_urls.length, 1);
});

for (const bad of ["", "  ", "../keys"]) {
  test(`getDelivery refuses ${JSON.stringify(bad)} before any request`, async () => {
    const t = make();
    await assert.rejects(t.client.getDelivery(bad), ValidationError);
    assert.equal(t.calls.length, 0);
  });
}
