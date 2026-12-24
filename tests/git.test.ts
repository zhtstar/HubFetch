import { expect, it } from "vitest";
import { commands } from "../src/lib/commands";
const m = { kind: "model", id: "nv-community/Labs" } as const;
const d = { kind: "dataset", id: "test/Example" } as const;

it.each([
  ["hf", "https://huggingface.co", ""],
  ["mirror", "https://hf-mirror.com", ""],
  ["ms", "https://www.modelscope.cn", ".git"],
] as const)("builds %s clone links for both kinds", (source, host, suffix) => {
  expect(commands(m, source, "bash", "")?.git?.clone).toBe(
    "git clone " + host + "/nv-community/Labs" + suffix,
  );
  const git = commands(d, source, "bash", "./data folder")!.git!;
  expect(git.install).toBe("git lfs install");
  expect(git.clone).toBe(
    "git clone " +
      host +
      "/datasets/test/Example" +
      suffix +
      ' "./data folder"',
  );
  expect(git.skip).toBe("GIT_LFS_SKIP_SMUDGE=1 " + git.clone);
});
it("keeps the selected branch on HF and clears it on ModelScope", () => {
  const v = { ...m, rev: "release/v1" };
  expect(commands(v, "hf", "bash", "")?.git?.clone).toContain(
    "--branch release/v1 ",
  );
  expect(commands(v, "ms", "bash", "")?.git?.clone).not.toContain("--branch");
});
it("does not clone the wrong revision or a whole repo in file mode", () => {
  expect(
    commands({ ...m, rev: "a".repeat(40) }, "hf", "bash", "")?.git,
  ).toBeUndefined();
  expect(commands(m, "hf", "bash", "", "README.md")?.git).toBeUndefined();
});
it("scopes PowerShell and CMD flags and preserves Windows paths", () => {
  const ps = commands(d, "hf", "ps", "D:\\Data Files\\demo")!.git!;
  expect(ps.clone).toContain('"D:/Data Files/demo"');
  expect(ps.skip).toContain("$env:GIT_LFS_SKIP_SMUDGE = $previous");
  const cmd = commands(m, "ms", "cmd", "D:\\model test")!.git!;
  expect(cmd.skip).toBe(
    'cmd /d /s /c "set GIT_LFS_SKIP_SMUDGE=1&&' + cmd.clone + '"',
  );
});
