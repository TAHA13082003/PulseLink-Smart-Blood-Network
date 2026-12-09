import test from "node:test";
import assert from "node:assert/strict";
import { api } from "../lib/api.ts";

test("refreshes an expired token once and retries", async () => {
  const store = new Map([["token", "old"], ["refresh", "r"]]);
  globalThis.sessionStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) };
  const seen = [];
  globalThis.fetch = async (url, init) => {
    seen.push(url);
    if (url === "/api/refresh/") return Response.json({ access: "new" });
    return init.headers.Authorization === "Bearer new" ? Response.json({ ok: 1 }) : Response.json({}, { status: 401 });
  };
  assert.deepEqual(await api("me/"), { ok: 1 });
  assert.deepEqual(seen, ["/api/me/", "/api/refresh/", "/api/me/"]);
});

function fake(respond) {
  const store = new Map([["token", "old"], ["refresh", "bad"]]);
  globalThis.sessionStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) };
  globalThis.fetch = async url => respond(url);
  return store;
}

test("logs out when the refresh token is rejected", async () => {
  const store = fake(() => Response.json({}, { status: 401 }));
  await assert.rejects(api("me/"), /Please log in/);
  assert.equal(store.size, 0);
});

test("shows server validation messages", async () => {
  fake(() => Response.json({ units: ["Too many."] }, { status: 400 }));
  await assert.rejects(api("requests/", "POST", {}), /Too many/);
});
