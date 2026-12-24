import { beforeEach, it, vi, expect } from "vitest";
let handle: (msg: any, sender: any, respond: (x: any) => void) => unknown;
const repo = { id: "research/Sample", kind: "dataset" };
const find = (args = {}) =>
  new Promise<any>((reply) =>
    handle(
      { app: "HubFetch", op: "find", repo, ...args },
      { id: "unit" },
      reply,
    ),
  );
const fake = vi.fn();
beforeEach(async () => {
  vi.resetModules();
  fake.mockReset();
  vi.stubGlobal("fetch", fake);
  vi.stubGlobal("browser", {
    storage: { local: { get: async () => ({}), set: async () => {} } },
    runtime: {
      id: "unit",
      onMessage: {
        addListener: (fn: typeof handle) => {
          handle = fn;
        },
      },
    },
  });
  vi.stubGlobal("defineBackground", (fn: () => void) => fn());
  await import("../src/entrypoints/background");
});
const respond = (v: unknown) =>
  fake.mockResolvedValueOnce({ ok: true, json: async () => v });
it.each([true, undefined])(
  "blocks unconfirmed visibility (%s)",
  async (privateFlag) => {
    respond({ id: repo.id, private: privateFlag });
    expect(await find()).toEqual({ error: "PRIVATE" });
    expect(fake).toHaveBeenCalledTimes(1);
  },
);
it("never sends a failed HF lookup to ModelScope", async () => {
  fake.mockRejectedValueOnce(new Error("network"));
  expect((await find()).error).toBe("PRIVATE");
  expect(fake).toHaveBeenCalledTimes(1);
});
it("only sends public names to the right endpoint, without cookies", async () => {
  respond({ ...repo, private: false });
  respond({ data: { datasets: [{ id: "other/Sample" }] } });
  expect((await find()).data[0].id).toBe("other/Sample");
  expect(fake.mock.calls[1]![0]).toBe(
    "https://modelscope.cn/openapi/v1/datasets?search=Sample&page_size=50",
  );
  for (const [, opts] of fake.mock.calls) expect(opts.credentials).toBe("omit");
});
it("checks a manual target without sending the HF id", async () => {
  respond({ data: { id: "demo/Other" } });
  expect((await find({ manual: "demo/Other" })).data[0].id).toBe("demo/Other");
  expect(fake.mock.calls[0]![0]).toBe(
    "https://modelscope.cn/openapi/v1/datasets/demo/Other",
  );
});
it("allows explicit public search without HF", async () => {
  respond({ data: { datasets: [] } });
  expect(await find({ op: "public-search" })).toEqual({ data: [] });
  expect(fake).toHaveBeenCalledTimes(1);
});
it("rejects malformed message IDs", async () => {
  expect((await find({ manual: "../../path" })).error).toBe("ID");
  expect(fake).not.toHaveBeenCalled();
});
