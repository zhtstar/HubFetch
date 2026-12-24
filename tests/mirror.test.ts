import { expect, it } from "vitest";
import { parseRepo, mirrorVisibility } from "../src/lib/repo";
import { commands } from "../src/lib/commands";

it("only trusts matching, explicit visibility on mirror pages", () => {
  const r = parseRepo("https://hf-mirror.com/datasets/test/Example")!;
  const props = (id: string, p?: boolean) =>
    JSON.stringify({ dataset: { id, repoType: "dataset", private: p } });
  expect(mirrorVisibility(r, props(r.id, false))).toBe(true);
  expect(mirrorVisibility(r, props(r.id, true))).toBe(false);
  expect(mirrorVisibility(r, props("other/Example", false))).toBeUndefined();
  expect(mirrorVisibility(r, props(r.id))).toBeUndefined();
  expect(
    mirrorVisibility({ ...r, mirror: undefined }, props(r.id, false)),
  ).toBeUndefined();
  expect(mirrorVisibility(r, "bad data")).toBeUndefined();
});
it.each(["https://hf-mirror.com", "hf-mirror.com"])(
  "recognizes %s links from the toolbar",
  (host) => {
    expect(parseRepo(host + "/Qwen/Qwen3-8B")).toEqual({
      kind: "model",
      id: "Qwen/Qwen3-8B",
      mirror: true,
    });
    expect(
      parseRepo(host + "/datasets/PrevisWorld/PrevisWorld/tree/main/data"),
    ).toEqual({
      kind: "dataset",
      id: "PrevisWorld/PrevisWorld",
      mirror: true,
      rev: "main",
    });
  },
);
it("preserves filenames, escaped revisions and the chosen channel", () => {
  const r = parseRepo(
    "https://hf-mirror.com/datasets/O/D/blob/dev%2Fv1/data/file%20a.json?download=true",
  )!;
  expect(r.file).toBe("data/file a.json");
  expect(r.rev).toBe("dev/v1");
  expect(commands(r, "mirror", "bash", "", r.file)?.cli).toContain(
    'hf download O/D "data/file a.json" --repo-type dataset --revision dev/v1',
  );
  expect(commands(r, "hf", "bash", "", r.file)?.cli).not.toContain(
    "HF_ENDPOINT",
  );
});
it.each([
  "https://hf-mirror.com",
  "https://hf-mirror.com/models",
  "https://hf-mirror.com/search/full-text",
  "https://hf-mirror.com.evil.org/a/b",
  "https://u@hf-mirror.com/a/b",
  "hf-mirror.com/login",
  "https://hf-mirror.com/spaces/a/b",
  "http://hf-mirror.com/a/b",
])("avoids injecting on %s", (url) => expect(parseRepo(url)).toBeUndefined());
