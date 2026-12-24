export type Kind = "model" | "dataset";
export type Repo = {
  kind: Kind;
  id: string;
  file?: string;
  rev?: string;
  mirror?: true;
};
export type Source = "hf" | "mirror" | "ms";
export const validId = (s: string) =>
  typeof s === "string" &&
  s.length <= 200 &&
  /^[a-zA-Z0-9_][\w.-]*\/[a-zA-Z0-9_][\w.-]*$/.test(s) &&
  !s.includes("..");
export const validKind = (v: unknown): v is Kind =>
  v === "model" || v === "dataset";
export const webPath = ({ id, kind }: Repo) =>
  (kind === "dataset" ? "/datasets/" : "/") + id;
const reserved = new Set(
  "search spaces models datasets organizations orgs settings docs collections blog papers api join login pricing learn enterprise tasks users discussions posts buckets kernels jobs chat trending notifications new oauth inference-providers".split(
    " ",
  ),
);
export function parseRepo(
  input: string,
  kind: Kind = "model",
): Repo | undefined {
  const raw = input.trim();
  const s = /^(?:hf-mirror\.com|huggingface\.co)\//i.test(raw)
    ? "https://" + raw
    : raw;
  if (validId(s) && !reserved.has(s.split("/")[0]!)) return { kind, id: s };
  try {
    const u = new URL(
      s.startsWith("https://")
        ? s
        : "https://huggingface.co/" + s.replace(/^\//, ""),
    );
    const mirror = u.origin === "https://hf-mirror.com";
    if (
      (!mirror && u.origin !== "https://huggingface.co") ||
      u.username ||
      u.password
    )
      return;
    const p = u.pathname.slice(1).replace(/\/$/, "").split("/");
    const ds = p[0] === "datasets";
    if (ds) p.shift();
    else if (reserved.has(p[0] || "")) return;
    const [owner, name, view = "", ref, ...path] = p;
    const id = [owner, name].join("/");
    if (
      !validId(id) ||
      (view &&
        ![
          "tree",
          "blob",
          "resolve",
          "raw",
          "discussions",
          "commits",
          "commit",
          "community",
          "viewer",
          "settings",
          "pulls",
          "refs",
          "files",
          "likes",
          "history",
          "compare",
        ].includes(view))
    )
      return;
    const r: Repo = { id, kind: ds ? "dataset" : "model" };
    if (mirror) r.mirror = true;
    if (
      ref &&
      ["tree", "blob", "resolve", "raw", "commits", "commit"].includes(view)
    )
      r.rev = decodeURIComponent(ref);
    if (path.length && ["blob", "resolve", "raw"].includes(view))
      r.file = decodeURIComponent(path.join("/"));
    return r;
  } catch {
    return;
  }
}
// Accept only an explicit visibility flag from the matching repository header.
export function mirrorVisibility(
  repo: Repo,
  props: string | null,
): boolean | undefined {
  if (!repo.mirror || !props) return;
  try {
    const item = JSON.parse(props)?.[repo.kind];
    if (
      item?.id === repo.id &&
      item.repoType === repo.kind &&
      typeof item.private === "boolean"
    )
      return !item.private;
  } catch {
    /* Missing or changed header metadata requires the anonymous check. */
  }
}
export function msId(input: string, kind: Kind) {
  const s = input.trim();
  if (validId(s)) return s;
  try {
    const u = new URL(s);
    const [, type, a, b] = u.pathname.split("/");
    const id = [a, b].join("/");
    if (
      ["https://modelscope.cn", "https://www.modelscope.cn"].includes(
        u.origin,
      ) &&
      type === kind + "s" &&
      validId(id)
    )
      return id;
  } catch {}
}
export function safePath(v: string, file = false) {
  return (
    !!v &&
    v.length <= 1000 &&
    !/[\x00-\x1f\x7f]/.test(v) &&
    /^[\p{L}\p{N}\p{M} _.,@+\\/:()=-]+$/u.test(v) &&
    !v.startsWith("-") &&
    !v.split(/[\\/]/).includes("..") &&
    (!file ||
      (!/[:\\]/.test(v) &&
        !v.startsWith("/") &&
        !v.endsWith("/") &&
        !v.includes("//") &&
        !v.split("/").includes(".")))
  );
}
