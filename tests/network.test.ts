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
const storageGet = vi.fn();
beforeEach(async () => {
  vi.resetModules();
  fake.mockReset();
  storageGet.mockReset().mockResolvedValue({ msConsent: true });
  vi.stubGlobal("fetch", fake);
  vi.stubGlobal("browser", {
    storage: { local: { get: storageGet, set: async () => {} } },
    runtime: {
      id: "unit",
      getURL: () => "chrome-extension://unit/",
      onMessage: {
        addListener: (fn: typeof handle) => {
          handle = fn;
        },
      },
    },
  });

  await import("../src/entrypoints/background");
});
const respond = (v: unknown) =>
  fake.mockResolvedValueOnce({ ok: true, json: async () => v });
it.each([true, undefined])(
  "blocks unconfirmed visibility (%s)",
  async (privateFlag) => {
    respond({ id: repo.id, private: privateFlag });
    expect(await find()).toEqual({ error: privateFlag ? "HIDDEN" : "PRIVATE" });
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
it("checks mirror metadata without depending on direct HF access", async () => {
  respond({ ...repo, private: false });
  respond({ data: { datasets: [] } });
  expect(await find({ repo: { ...repo, mirror: true } })).toEqual({ data: [] });
  expect(fake.mock.calls[0]![0]).toBe(
    "https://hf-mirror.com/api/datasets/research/Sample?expand=private",
  );
  expect(
    fake.mock.calls.every(
      ([url]) => !url.startsWith("https://huggingface.co/"),
    ),
  ).toBe(true);
});
it("fails closed if mirror access is challenged", async () => {
  fake.mockResolvedValueOnce({ ok: false, status: 403 });
  expect((await find({ repo: { ...repo, mirror: true } })).error).toBe(
    "PRIVATE",
  );
  expect(fake).toHaveBeenCalledTimes(1);
});
it("uses explicit mirror page visibility to avoid a redirect to the main site", async () => {
  respond({ data: { datasets: [] } });
  expect(
    await find({ repo: { ...repo, mirror: true }, mirrorPublic: true }),
  ).toEqual({ data: [] });
  expect(fake).toHaveBeenCalledTimes(1);
  expect(fake.mock.calls[0]![0]).toMatch(/^https:\/\/modelscope\.cn\//);
});
it("does not query a private mirror page or trust mirror flags on HF", async () => {
  expect(
    (await find({ repo: { ...repo, mirror: true }, mirrorPublic: false }))
      .error,
  ).toBe("HIDDEN");
  expect(fake).not.toHaveBeenCalled();
  respond({ ...repo, private: true });
  expect((await find({ mirrorPublic: true })).error).toBe("HIDDEN");
  expect(fake).toHaveBeenCalledTimes(1);
});
it.each(["find", "public-search", "compare"])(
  "does not contact either host without consent for %s",
  async (op) => {
    storageGet.mockResolvedValue({});
    expect(await find({ op })).toEqual({ error: "CONSENT" });
    expect(fake).not.toHaveBeenCalled();
  },
);
it("rechecks consent before sending a name after an asynchronous check", async () => {
  storageGet.mockResolvedValueOnce({ msConsent: true }).mockResolvedValue({});
  respond({ ...repo, private: false });
  expect((await find()).error).toBe("CONSENT");
  expect(fake).toHaveBeenCalledTimes(1);
});
it("checks the Firefox permission independently of the local switch", async () => {
  vi.resetModules();
  const contains = vi.fn().mockResolvedValue(false);
  const remove = vi.fn();
  const addListener = vi.fn();
  vi.stubGlobal("browser", {
    ...browser,
    runtime: { ...browser.runtime, getURL: () => "moz-extension://unit/" },
    permissions: { contains, onRemoved: { addListener } },
    storage: { local: { get: storageGet, remove } },
  });
  await import("../src/entrypoints/background");
  expect(await find()).toEqual({ error: "CONSENT" });
  expect(contains).toHaveBeenCalledWith({
    data_collection: ["websiteContent", "searchTerms", "browsingActivity"],
  });
  expect(fake).not.toHaveBeenCalled();
  await addListener.mock.calls[0]![0]();
  expect(remove).toHaveBeenCalledWith(["msConsent", "matches"]);
});
it("rejects malformed message IDs", async () => {
  expect((await find({ manual: "../../path" })).error).toBe("ID");
  expect(fake).not.toHaveBeenCalled();
});
