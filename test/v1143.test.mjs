// 1.14.3: a 403 payment-required is an InsufficientFundsError (as in Python), and Retry-After is honoured.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  FotoHub,
  InsufficientFundsError,
  PermissionError,
  FotoHubError,
  RateLimitError,
  ServerError,
} from "../.test-build/index.js";

function make(answers, maxRetries = 2) {
  const queue = [...answers];
  const sleeps = [];
  const fetch = async () => {
    const [status, payload, headers] = queue.shift() ?? [200, {}];
    return new Response(JSON.stringify(payload), {
      status,
      headers: { "content-type": "application/json", ...(headers ?? {}) },
    });
  };
  const client = new FotoHub({ apiKey: "fh_test_key", baseUrl: "https://api.test", fetch, maxRetries });
  client.sleep = async (ms) => { sleeps.push(ms); };
  return { client, sleeps };
}

async function rejects(p) {
  try { await p; } catch (e) { return e; }
  assert.fail("expected a rejection");
}

test("version is 1.14.3 everywhere", () => {
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url)));
  const lock = JSON.parse(readFileSync(new URL("../package-lock.json", import.meta.url)));
  assert.equal(pkg.version, "1.14.3");
  assert.equal(lock.version, "1.14.3");
  assert.equal(lock.packages[""].version, "1.14.3");
});

test("403 payment-required in an error envelope is an InsufficientFundsError and still a PermissionError", async () => {
  const { client } = make([[403, { error: { code: "payment-required", message: "wallet is empty", details: { required_usd: 0.05, balance_usd: 0 } } }]], 0);
  const e = await rejects(client.generateImage({ prompt: "a cat", model: "m" }));
  assert.ok(e instanceof InsufficientFundsError);
  assert.ok(e instanceof PermissionError);
  assert.ok(e instanceof FotoHubError);
  assert.equal(e.statusCode, 403);
  assert.equal(e.code, "payment-required");
  assert.equal(e.requiredUsd, 0.05);
  assert.equal(e.balanceUsd, 0);
});

test("403 payment-required in a FastAPI detail dict is an InsufficientFundsError", async () => {
  const { client } = make([[403, { detail: { code: "payment-required", message: "top up", topup_url: "https://fotohub.app/console/wallet", shortfall_usd: 1.5 } }]], 0);
  const e = await rejects(client.generateImage({ prompt: "a cat", model: "m" }));
  assert.ok(e instanceof InsufficientFundsError);
  assert.equal(e.statusCode, 403);
  assert.equal(e.topupUrl, "https://fotohub.app/console/wallet");
  assert.equal(e.shortfallUsd, 1.5);
});

test("an ordinary 403 stays a plain PermissionError, and a 402 keeps status 402", async () => {
  let { client } = make([[403, { detail: "forbidden" }]], 0);
  let e = await rejects(client.generateImage({ prompt: "a cat", model: "m" }));
  assert.ok(e instanceof PermissionError);
  assert.ok(!(e instanceof InsufficientFundsError));
  ({ client } = make([[402, { detail: { required_usd: 1, balance_usd: 0 } }]], 0));
  e = await rejects(client.generateImage({ prompt: "a cat", model: "m" }));
  assert.ok(e instanceof InsufficientFundsError);
  assert.equal(e.statusCode, 402);
});

test("429 waits for Retry-After seconds when that is longer than the backoff", async () => {
  const { client, sleeps } = make([[429, { detail: "slow" }, { "retry-after": "7" }], [200, { images: [], model: "m", billing: {} }]]);
  await client.generateImage({ prompt: "a cat", model: "m" });
  assert.deepEqual(sleeps, [7000]);
});

test("503 honours Retry-After too", async () => {
  const { client, sleeps } = make([[503, { detail: "busy" }, { "retry-after": "5" }], [200, { images: [], model: "m", billing: {} }]]);
  await client.generateImage({ prompt: "a cat", model: "m" });
  assert.deepEqual(sleeps, [5000]);
});

test("Retry-After as an HTTP date", async () => {
  const when = new Date(Date.now() + 12_000).toUTCString();
  const { client, sleeps } = make([[429, { detail: "slow" }, { "retry-after": when }], [200, { images: [], model: "m", billing: {} }]]);
  await client.generateImage({ prompt: "a cat", model: "m" });
  assert.equal(sleeps.length, 1);
  assert.ok(sleeps[0] >= 9000 && sleeps[0] <= 12_000, `slept ${sleeps[0]}`);
});

test("Retry-After is capped at 60 s", async () => {
  const { client, sleeps } = make([[429, { detail: "slow" }, { "retry-after": "86400" }], [200, { images: [], model: "m", billing: {} }]]);
  await client.generateImage({ prompt: "a cat", model: "m" });
  assert.deepEqual(sleeps, [60_000]);
});

test("a short or unusable Retry-After never shortens the backoff", async () => {
  const { client, sleeps } = make([
    [429, { detail: "slow" }, { "retry-after": "0" }],
    [503, { detail: "busy" }, { "retry-after": "garbage" }],
    [200, { images: [], model: "m", billing: {} }],
  ]);
  await client.generateImage({ prompt: "a cat", model: "m" });
  assert.deepEqual(sleeps, [1000, 2000]);
});

test("RateLimitError.retryAfter parses seconds and dates, never NaN", async () => {
  let { client } = make([[429, { detail: "slow" }, { "retry-after": "42" }]], 0);
  let e = await rejects(client.generateImage({ prompt: "a", model: "m" }));
  assert.ok(e instanceof RateLimitError);
  assert.equal(e.retryAfter, 42);
  const when = new Date(Date.now() + 30_000).toUTCString();
  ({ client } = make([[429, { detail: "slow" }, { "retry-after": when }]], 0));
  e = await rejects(client.generateImage({ prompt: "a", model: "m" }));
  assert.ok(e.retryAfter >= 27 && e.retryAfter <= 30, `retryAfter ${e.retryAfter}`);
  ({ client } = make([[429, { detail: "slow" }, { "retry-after": "nope" }]], 0));
  e = await rejects(client.generateImage({ prompt: "a", model: "m" }));
  assert.equal(e.retryAfter, undefined);
});

test("exhausted 503 retries still surface a ServerError", async () => {
  const { client } = make([[503, { detail: "busy" }, { "retry-after": "1" }], [503, { detail: "busy" }]], 1);
  const e = await rejects(client.generateImage({ prompt: "a", model: "m" }));
  assert.ok(e instanceof ServerError);
});
