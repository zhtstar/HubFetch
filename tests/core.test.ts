import { it, expect, describe } from "vitest";
import { parseRepo, msId } from "../src/lib/repo";
import { commands } from "../src/lib/commands";
import { preferred, rank, compare } from "../src/lib/match";
const r = { kind: "model", id: "nvidia/Labs" } as const;
const ds = { kind: "dataset", id: "PrevisWorld/PrevisWorld" } as const;
describe("Repository links", () => {
  it("keeps filenames and encoded revisions", () => {
    expect(
      parseRepo(
        "https://huggingface.co/nvidia/Labs/blob/v1%2Fdev/f/a%20b.json?download=true",
      ),
    ).toEqual({ ...r, file: "f/a b.json", rev: "v1/dev" });
  });
  it("uses dataset URL over manual type", () =>
    expect(
      parseRepo("https://huggingface.co/datasets/PrevisWorld/PrevisWorld"),
    ).toEqual(ds));
  it.each([
    "https://huggingface.co/spaces/a/b",
    "https://huggingface.co/docs/hub",
    "https://other.com/a/b",
    "https://huggingface.co/datasets",
    "a",
    "b/b;bad",
    "a/b/c",
    "https://huggingface.co/%20/x",
  ])("rejects %s", (v) => expect(parseRepo(v)).toBeUndefined());
  it("checks manual MS type and host", () => {
    expect(
      msId("https://www.modelscope.cn/models/nv-community/Labs/files", "model"),
    ).toBe("nv-community/Labs");
    expect(
      msId("https://modelscope.cn/models/nv-community/Labs", "dataset"),
    ).toBeUndefined();
  });
});
describe("Commands", () => {
  it("quotes spaces and sets model revision", () =>
    expect(
      commands(
        { ...r, rev: "dev" },
        "hf",
        "bash",
        "./my model",
        "dir/file.json",
      )?.cli,
    ).toBe(
      'hf download nvidia/Labs dir/file.json --revision dev --local-dir "./my model"',
    ));
  it("uses actual dataset flags and cache", () => {
    expect(commands(ds, "hf", "bash", "")?.cli).toBe(
      "hf download PrevisWorld/PrevisWorld --repo-type dataset",
    );
    expect(commands(ds, "ms", "ps", "./data")?.cli).toBe(
      "modelscope download --dataset PrevisWorld/PrevisWorld --local_dir ./data",
    );
    expect(commands(ds, "ms", "ps", "./data")?.sdk).toContain(
      "dataset_snapshot_download",
    );
  });
  it.each(["bash", "cmd", "ps"] as const)("anonymous mirror on %s", (sh) => {
    const c = commands(ds, "mirror", sh, "./a b", "x.csv")!;
    expect(c.cli).toContain("HF_HUB_DISABLE_IMPLICIT_TOKEN");
    expect(c.cli).toContain(
      "hf download PrevisWorld/PrevisWorld x.csv --repo-type dataset",
    );
    expect(c.sdk).toContain("token=False");
    expect(c.sdk).toContain("hf_hub_download");
  });
  it.each([
    "../token",
    "a&whoami",
    "a\nid",
    "%PATH%",
    '"abc"',
    "--token",
    "`id`",
    "$(exit)",
    "|ls",
  ])("blocks unsafe arguments %s", (v) => {
    expect(commands(r, "ms", "cmd", v)).toBeUndefined();
    expect(commands(r, "hf", "bash", "", v)).toBeUndefined();
  });
});
it("does not leave an escaped quote in Windows paths", () => {
  expect(commands(r, "hf", "ps", "C:\\my models\\")?.cli).toContain(
    '"C:/my models/"',
  );
  expect(commands(r, "hf", "bash", "", "a//b")).toBeUndefined();
});
it("compares the union of root weights without trusting missing hashes", () => {
  const hash = "a".repeat(64);
  const a = ["same.bin", "missing.gguf", "unverified.bin"].map((path) => ({
    type: "file",
    path,
    size: 1,
    lfs: { oid: hash },
  }));
  const b = [
    { Path: "same.bin", Size: 1, Sha256: hash.toUpperCase() },
    { Path: "unverified.bin", Size: 1 },
    { Path: "extra.bin", Size: 1 },
    { Path: "sub/file.bin", Size: 1 },
  ];
  expect(compare(a, b)).toEqual({
    count: 4,
    equal: 1,
    diff: ["missing.gguf", "extra.bin"],
  });
});
describe("Matching", () => {
  const names = ["x/Labs-GGUF", "nv-community/Labs", "test/Labs"];
  it("prefers a unique same-name result", () =>
    expect(
      preferred(
        rank(
          names.slice(0, 2).map((id) => ({ id })),
          r.id,
        ),
        r.id,
      ),
    ).toBe(names[1]));
  it("never silently selects one of multiple matches or only variants", () => {
    expect(
      preferred(
        rank(
          names.map((id) => ({ id })),
          r.id,
        ),
        r.id,
      ),
    ).toBe("");
    expect(preferred(rank([{ id: names[0] }], r.id), r.id)).toBe("");
  });
  it("reports a different tokenizer without claiming the whole repo is identical", () => {
    const hash = "a".repeat(64);
    const a = [
      { type: "file", path: "m.safetensors", size: 1, lfs: { oid: hash } },
      { type: "file", path: "tokenizer.json", size: 2 },
    ];
    const b = [
      { Path: "m.safetensors", Size: 1, Sha256: hash },
      { Name: "tokenizer.json", Size: 3 },
    ];
    expect(compare(a, b)).toEqual({
      count: 1,
      equal: 1,
      diff: ["tokenizer.json"],
    });
    expect(compare(a, []).equal).toBe(0);
  });
});
