import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createAdaptorServer } from "@hono/node-server";
import { app } from "../dist/app.js";
import worker from "../dist/worker.js";

let server;
let baseUrl;
before(async () => {
  server = createAdaptorServer({ fetch: (request) => app.fetch(request, {}) });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test("public sports config needs no session; without DB yields 503 in Node and Worker", async () => {
  const node = await fetch(`${baseUrl}/public/sports`);
  const edge = await worker.fetch(new Request("https://sportsync.test/public/sports"), {});
  for (const response of [node, edge]) {
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: "Database not configured" });
  }
});
