import { useEffect, useState, useRef } from "react";
import { ExternalLink, RefreshCw, Search, ShieldCheck } from "lucide-react";
import { msId, mirrorVisibility, type Repo } from "../lib/repo";
import { preferred, type Hit, type compare } from "../lib/match";
type Translate = (zh: string, en: string) => string;
type Result = ReturnType<typeof compare>;
async function send(op: string, repo: Repo, manual?: string, refresh = false) {
  let mirrorPublic: boolean | undefined;
  if (
    op === "find" &&
    !manual &&
    repo.mirror &&
    location.origin === "https://hf-mirror.com"
  ) {
    const target = repo.kind === "dataset" ? "DatasetHeader" : "ModelHeader";
    const props = document
      .querySelector('[data-target="' + target + '"][data-props]')
      ?.getAttribute("data-props");
    mirrorPublic = mirrorVisibility(repo, props ?? null);
  }
  const r = await browser.runtime.sendMessage({
    mirrorPublic,
    app: "HubFetch",
    op,
    repo,
    manual,
    refresh,
  });
  if (!r || r.error) throw Error(r?.error);
  return r.data;
}
function Verify({ repo, id, t }: { repo: Repo; id: string; t: Translate }) {
  const [state, set] = useState<Result | "error" | "pending">("pending");
  useEffect(() => {
    let active = true;
    send("compare", repo, id)
      .then((r) => active && set(r))
      .catch(() => active && set("error"));
    return () => {
      active = false;
    };
  }, [id, repo]);
  if (state === "pending")
    return <p>{t("正在比对权重元数据…", "Comparing weight metadata…")}</p>;
  if (state === "error" || !state.count)
    return (
      <p>
        {t(
          "无法核对权重，请检查仓库文件。",
          "Unable to verify weights. Check the files.",
        )}
      </p>
    );
  return (
    <>
      <p className={state.count === state.equal ? "good" : "warn"}>
        <ShieldCheck size={15} />{" "}
        {t("根目录权重哈希一致", "Matching top-level weight hashes")}{" "}
        {state.equal}/{state.count}
      </p>
      {state.diff.length > 0 && (
        <p className="warn">
          {t("发现差异", "Differences detected")} · {state.diff.join(", ")}
        </p>
      )}
    </>
  );
}
export function Scope({
  repo,
  onPick,
  t,
}: {
  repo: Repo;
  onPick: (s: string) => void;
  t: Translate;
}) {
  const [list, setList] = useState<Hit[]>([]),
    [picked, pick] = useState(""),
    [input, edit] = useState(""),
    [status, set] = useState("pending");
  const serial = useRef(0);
  const exact = list.filter(
    (x) =>
      x.id.toLowerCase().split("/")[1] === repo.id.toLowerCase().split("/")[1],
  );
  const [showAll, expand] = useState(false);
  const shown = exact.length && !showAll ? exact : list;
  function choose(id: string) {
    pick(id);
    onPick(id);
  }
  async function lookup(manual?: string, refresh = false, explicit = false) {
    const n = ++serial.current;
    expand(false);
    set("pending");
    setList([]);
    choose("");
    try {
      const hits: Hit[] = await send(
        explicit ? "public-search" : "find",
        repo,
        manual,
        refresh,
      );
      if (n !== serial.current) return;
      setList(hits);
      set(hits.length ? "ok" : "none");
      choose(manual ? hits[0]?.id || "" : preferred(hits, repo.id));
    } catch (e) {
      if (n === serial.current)
        set(
          e instanceof Error && e.message === "PRIVATE" ? "private" : "error",
        );
    }
  }
  useEffect(() => {
    lookup();
    return () => {
      serial.current++;
    };
  }, [repo]);
  const match = list.find((x) => x.id === picked);
  const custom = msId(input, repo.kind);
  return (
    <section className="scope">
      <div className="row">
        <strong>{t("魔搭仓库", "ModelScope repository")}</strong>
        <button className="link" onClick={() => lookup(undefined, true)}>
          <RefreshCw size={13} />
          {t("重新查询", "Refresh")}
        </button>
      </div>
      {status === "pending" && (
        <p role="status">
          {t(
            "检查公开状态并查找候选仓库…",
            "Checking public access and finding repositories…",
          )}
        </p>
      )}
      {status === "none" && (
        <p>
          {t(
            "未找到候选，可手动指定公开仓库。",
            "No results. Enter a public repository below.",
          )}
        </p>
      )}
      {status === "private" && (
        <p>
          {t(
            "无法确认来源仓库公开可见，未向魔搭发送仓库名。可手动指定公开的魔搭仓库。",
            "Could not confirm public access on the source site. No name sent. Enter a public ModelScope ID below.",
          )}
        </p>
      )}
      {status === "private" && (
        <button className="link" onClick={() => lookup(undefined, true, true)}>
          {t(
            "确认名称公开，发送仓库名到魔搭搜索",
            "Name is public. Send name to ModelScope",
          )}
        </button>
      )}
      {status === "error" && (
        <p role="alert">
          {t(
            "查询失败，请检查网络或仓库 ID 后重试。",
            "Lookup failed. Check your connection or repository ID.",
          )}
        </p>
      )}
      {exact.length > 1 && !picked && (
        <p>
          {t(
            "发现多个同名仓库，请选择发布者。",
            "Multiple exact matches. Choose the publisher.",
          )}
        </p>
      )}
      {list.length > 0 && (
        <select
          aria-label="ModelScope repository"
          value={picked}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">
            {t(
              "请选择对应仓库，注意区分量化版",
              "Choose a repository, check for variants",
            )}
          </option>
          {shown.map((x) => (
            <option key={x.id} value={x.id}>
              {x.id}
            </option>
          ))}
        </select>
      )}
      {exact.length > 0 &&
        exact.length < list.length &&
        !showAll &&
        !picked && (
          <button className="link" onClick={() => expand(true)}>
            {t("也显示名称不同的结果", "Include differently named results")} (
            {list.length - exact.length})
          </button>
        )}
      {match && (
        <>
          <a
            className="target"
            href={"https://modelscope.cn/" + repo.kind + "s/" + picked}
            target="_blank"
            rel="noreferrer"
          >
            {picked}
            <ExternalLink size={13} />
          </a>
          <p>
            {match.size > 0 && (match.size / 1e9).toFixed(2) + " GB · "}
            {match.gated && t("需授权 · ", "Gated · ")}
            {t(
              "魔搭默认版本，复制前请核对来源与文件。",
              "ModelScope default revision. Check origin and files.",
            )}
          </p>
          {repo.kind === "model" && (!repo.rev || repo.rev === "main") && (
            <Verify key={picked} repo={repo} id={picked} t={t} />
          )}
        </>
      )}
      <details open>
        <summary>
          {t("手动指定魔搭仓库", "Use another ModelScope repository")}
        </summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (custom) lookup(custom);
          }}
        >
          <input
            aria-label="ModelScope ID"
            value={input}
            onChange={(e) => edit(e.target.value)}
            placeholder={t(
              "用户名/名称 或魔搭链接",
              "Owner/name or ModelScope URL",
            )}
          />
          <button disabled={!custom} className="solid">
            <Search size={15} />
            {t("核实", "Check")}
          </button>
        </form>
      </details>
    </section>
  );
}
