import test from "node:test";
import assert from "node:assert/strict";
import { FotoHub } from "../dist/esm/index.js";

const SSE =
  'data: {"id":"c","object":"chat.completion.chunk","choices":[{"index":0,"delta":{"content":"Hi"}}]}\n\n' +
  'data: {"id":"c","object":"chat.completion.chunk","choices":[{"index":0,"delta":{"content":"!"}}]}\n\n' +
  'data: {"id":"c","object":"chat.completion.chunk","choices":[],"usage":{"total_tokens":5}}\n\n' +
  "data: [DONE]\n\n";

function client(fetchFn) {
  return new FotoHub({ apiKey: "fh_test", maxRetries: 0, fetch: fetchFn });
}

test("chatStream sends stream:true and yields chunks", async () => {
  let body;
  const c = client(async (_u, init) => {
    body = JSON.parse(init.body);
    return new Response(SSE, { status: 200, headers: { "content-type": "text/event-stream" } });
  });
  const stream = await c.chatStream({ messages: [{ role: "user", content: "x" }], model: "gpt-5.6-luna" });
  const text = await stream.toText();
  assert.equal(text, "Hi!");
  assert.equal(body.stream, true);
});

test("chat passes tools and tool_choice and returns tool_calls", async () => {
  let body;
  const c = client(async (_u, init) => {
    body = JSON.parse(init.body);
    return Response.json({ choices: [{ finish_reason: "tool_calls", message: { tool_calls: [{ id: "t" }] } }] });
  });
  const tools = [{ type: "function", function: { name: "f", parameters: {} } }];
  const r = await c.chat({ messages: [{ role: "user", content: "x" }], tools, tool_choice: "auto" });
  assert.deepEqual(body.tools, tools);
  assert.equal(body.tool_choice, "auto");
  assert.equal(body.stream, false);
  assert.equal(r.choices[0].finish_reason, "tool_calls");
});

test("chatStream surfaces API errors", async () => {
  const c = client(async () => Response.json({ error: { code: "model_not_available", message: "gone" } }, { status: 400 }));
  await assert.rejects(() => c.chatStream({ messages: [{ role: "user", content: "x" }], model: "claude-x" }), /gone|model_not_available/);
});
