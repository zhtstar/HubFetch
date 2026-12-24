import { validId } from "./repo";
export interface Hit {
  id: string;
  size: number;
  gated: boolean;
}
export function rank(data: any[], id: string): Hit[] {
  const lower = id.toLowerCase(),
    name = lower.split("/")[1];
  const score = (s: string) =>
    s.toLowerCase() === lower
      ? 2
      : s.toLowerCase().split("/")[1] === name
        ? 1
        : 0;
  return data
    .filter((x) => validId(x?.id) && !x.private)
    .map((x) => ({
      id: x.id as string,
      size: Number(x.file_size) || 0,
      gated: !!(x.gated || x.login_required),
    }))
    .sort((a, b) => score(b.id) - score(a.id));
}
export function preferred(hits: Hit[], id: string) {
  const same = hits.filter(
    (h) => h.id.toLowerCase().split("/")[1] === id.toLowerCase().split("/")[1],
  );
  return same.length === 1 ? same[0]!.id : "";
}
export function compare(hf: any[], ms: any[]) {
  const files = new Map(
    ms.filter((x) => x.Type !== "tree").map((x) => [x.Path || x.Name, x]),
  );
  const source = new Map(
    hf.filter((f) => f.type === "file").map((f) => [f.path, f]),
  );
  const weights = new Set(
    [...source.keys(), ...files.keys()].filter(
      (path) =>
        typeof path === "string" &&
        /^[^/]+\.(safetensors|bin|gguf)$/i.test(path),
    ),
  );
  const diff: string[] = [];
  let equal = 0;
  for (const path of new Set([...source.keys(), ...weights])) {
    const f = source.get(path),
      other = files.get(path);
    if (!f || !other) {
      if (weights.has(path)) diff.push(path);
      continue;
    }
    const hash = f.lfs?.oid;
    const both =
      /^[a-f0-9]{64}$/i.test(hash) && /^[a-f0-9]{64}$/i.test(other.Sha256);
    if (
      other.Size !== f.size ||
      (both && hash.toLowerCase() !== other.Sha256.toLowerCase())
    )
      diff.push(f.path);
    else if (both && weights.has(path)) equal++;
  }
  return { equal, count: weights.size, diff: diff.slice(0, 8) };
}
