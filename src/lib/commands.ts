import { type Repo, type Source, validId, safePath, validKind } from "./repo";
export type Shell = "bash" | "ps" | "cmd";
export function commands(
  r: Repo,
  source: Source,
  shell: Shell,
  dir: string,
  file = "",
) {
  const ms = source === "ms",
    mirror = source === "mirror",
    ds = r.kind === "dataset";
  const rev = ms ? "" : r.rev || "";
  if (
    !validKind(r.kind) ||
    !validId(r.id) ||
    (dir && !safePath(dir)) ||
    (file && !safePath(file, true)) ||
    (rev && !/^[a-zA-Z0-9_][\w./-]*$/.test(rev))
  )
    return;
  const quote = (s: string) => (/^[-\w./]+$/.test(s) ? s : '"' + s + '"');
  const bin = ms ? "modelscope download --" + r.kind : "hf download";
  const base = [
    bin,
    r.id,
    file && quote(file),
    !ms && ds ? "--repo-type dataset" : "",
    rev && "--revision " + rev,
    dir && (ms ? "--local_dir " : "--local-dir ") + quote(dir),
  ]
    .filter(Boolean)
    .join(" ");
  const host = "https://hf-mirror.com";
  let cli = base;
  if (mirror) {
    if (shell === "bash")
      cli = "HF_ENDPOINT=" + host + " HF_HUB_DISABLE_IMPLICIT_TOKEN=1 " + base;
    if (shell === "cmd")
      cli =
        'cmd /d /c "set HF_ENDPOINT=' +
        host +
        "&&set HF_HUB_DISABLE_IMPLICIT_TOKEN=1&&" +
        base +
        '"';
    if (shell === "ps")
      cli = [
        "& {",
        "$oldEndpoint = $env:HF_ENDPOINT",
        "$oldTokenMode = $env:HF_HUB_DISABLE_IMPLICIT_TOKEN",
        "try {",
        '  $env:HF_ENDPOINT = "' + host + '"',
        '  $env:HF_HUB_DISABLE_IMPLICIT_TOKEN = "1"',
        "  " + base,
        "} finally {",
        "  $env:HF_ENDPOINT = $oldEndpoint",
        "  $env:HF_HUB_DISABLE_IMPLICIT_TOKEN = $oldTokenMode",
        "}",
        "}",
      ].join("\n");
  }
  const fn = ms
    ? ds
      ? "dataset_snapshot_download"
      : "snapshot_download"
    : file
      ? "hf_hub_download"
      : "snapshot_download";
  const module = ms
    ? ds
      ? "modelscope.hub.snapshot_download"
      : "modelscope"
    : "huggingface_hub";
  const py = JSON.stringify;
  const args = [
    py(r.id),
    file &&
      (ms ? "allow_file_pattern=[" + py(file) + "]" : "filename=" + py(file)),
    ds && !ms && 'repo_type="dataset"',
    rev && "revision=" + py(rev),
    dir && "local_dir=" + py(dir),
    mirror && 'endpoint="' + host + '"',
    mirror && "token=False",
  ].filter(Boolean);
  const sdk =
    "from " +
    module +
    " import " +
    fn +
    "\n\n" +
    fn +
    "(\n    " +
    args.join(",\n    ") +
    "\n)";
  return {
    cli,
    sdk,
    install:
      "python -m pip install -U " + (ms ? "modelscope" : "huggingface_hub"),
  };
}
