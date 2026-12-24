import { api, optionalData, firefox } from "../lib/api";
async function allowed() {
  if ((await api.storage.local.get("msConsent")).msConsent !== true)
    return false;
  return !firefox || (await api.permissions.contains(optionalData));
}
if (firefox)
  api.permissions.onRemoved.addListener(async () => {
    if (!(await api.permissions.contains(optionalData)))
      await api.storage.local.remove(["msConsent", "matches"]);
  });
import { validKind, validId, type Repo } from "../lib/repo";
import { compare, rank } from "../lib/match";
const HF = "https://huggingface.co/api/",
  MS = "https://modelscope.cn/";
async function read(url: string) {
  const res = await fetch(url, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw Error("HTTP " + res.status);
  if (res.headers?.get("Link")?.includes('rel="next"'))
    throw Error("INCOMPLETE");
  const json = await res.json();
  if (json.success === false) throw Error("API");
  return json;
}
async function request({
  op,
  repo: r,
  manual,
  refresh,
  mirrorPublic,
}: {
  op: string;
  repo: Repo;
  manual?: string;
  refresh?: boolean;
  mirrorPublic?: boolean;
}) {
  if (
    !r ||
    !validKind(r.kind) ||
    !validId(r.id) ||
    (manual !== undefined && !validId(manual))
  )
    throw Error("ID");
  const base = r.kind + "s/",
    hf = (r.mirror === true ? "https://hf-mirror.com/api/" : HF) + base + r.id;
  if (op === "compare" && manual && r.kind === "model") {
    const [a, b] = await Promise.all([
      read(hf + "/tree/main"),
      read(MS + "api/v1/models/" + manual + "/repo/files?Recursive=true"),
    ]);
    return compare(a, b.Data.Files);
  }
  if (op !== "find" && op !== "public-search") throw Error("ID");
  const url = MS + "openapi/v1/" + r.kind + "s";
  if (manual) {
    const data = (await read(url + "/" + manual)).data;
    if (data.id?.toLowerCase() !== manual.toLowerCase() || data.private)
      throw Error("ID");
    return rank([data], r.id);
  }
  // Fail closed. Do not send an unconfirmed Hugging Face ID to another host.
  if (op === "find" && r.mirror && mirrorPublic === false)
    throw Error("HIDDEN");
  if (op === "find" && !(r.mirror === true && mirrorPublic === true)) {
    const info = await read(hf + "?expand=private").catch(() => null);
    if (info?.private === true) throw Error("HIDDEN");
    if (
      info?.private !== false ||
      info.id?.toLowerCase() !== r.id.toLowerCase()
    )
      throw Error("PRIVATE");
  }
  const key = (r.mirror === true ? "mirror/" : "hf/") + base + r.id;
  const cached =
    ((await api.storage.local.get("matches")).matches as Record<
      string,
      { time: number; list: ReturnType<typeof rank> }
    >) || {};
  if (
    op === "find" &&
    !refresh &&
    cached[key] &&
    Date.now() - cached[key].time < 3600000
  )
    return cached[key].list;
  if (!(await allowed())) throw Error("CONSENT");
  const data = (
    await read(
      url +
        "?search=" +
        encodeURIComponent(r.id.split("/")[1]!) +
        "&page_size=50",
    )
  ).data;
  const items = data[base.slice(0, -1)];
  if (!Array.isArray(items)) throw Error("API");
  const list = rank(items, r.id);
  if (op === "public-search") return list;
  const recent = Object.entries(cached)
    .filter(([k, v]) => k !== key && Date.now() - v.time < 3600000)
    .slice(-39);
  if (await allowed())
    await api.storage.local.set({
      matches: {
        ...Object.fromEntries(recent),
        [key]: { time: Date.now(), list },
      },
    });
  return list;
}

api.runtime.onMessage.addListener((m, sender, reply) => {
  if (sender.id !== api.runtime.id || m?.app !== "HubFetch") return;
  if (firefox && m.op === "permission-page") {
    api.tabs.create({ url: api.runtime.getURL("popup.html#permission") }).then(
      () => reply({ opened: true }),
      () => reply({ opened: false }),
    );
    return true;
  }
  if (m.op === "disable") {
    api.storage.local
      .remove(["msConsent", "matches"])
      .then(async () => {
        if (firefox) await api.permissions.remove(optionalData);
        reply({ disabled: true });
      })
      .catch(() => reply({ disabled: false }));
    return true;
  }
  allowed()
    .then((ok) => {
      if (!ok) throw Error("CONSENT");
      return request(m);
    })
    .then((data) => reply({ data }))
    .catch((e) => reply({ error: e.message }));
  return true;
});
