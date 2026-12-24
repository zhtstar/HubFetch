import { RefreshCw, Search, ShieldCheck } from "lucide";
import { api } from "../lib/api";
import { msId, mirrorVisibility, type Repo } from "../lib/repo";
import { preferred, type Hit, type compare } from "../lib/match";
import { button, el, field, details, link, icon, type T } from "./dom";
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
  const r = await api.runtime.sendMessage({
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

export function scope(repo: Repo, t: T, picked: (id: string) => void) {
  let query = 0,
    check = 0;
  const output = el("div", "stack");
  const manual = field(
    "ModelScope ID",
    t("用户名/名称或魔搭链接", "Owner/name or ModelScope URL"),
  );
  const submit = button(
    "solid",
    () => {},
    icon(Search, 15),
    t("核实", "Check"),
  );
  submit.type = "submit";
  submit.disabled = true;
  manual.oninput = () => (submit.disabled = !msId(manual.value, repo.kind));
  const form = el("form", "", manual, submit);
  form.onsubmit = (e) => {
    e.preventDefault();
    const id = msId(manual.value, repo.kind);
    if (id) void lookup(id);
  };
  const section = el(
    "section",
    "scope",
    el(
      "div",
      "row",
      el("strong", "", t("魔搭仓库", "ModelScope repository")),
      button(
        "link",
        () => lookup(undefined, true),
        icon(RefreshCw, 13),
        t("重新查询", "Refresh"),
      ),
    ),
    output,
    details(
      "",
      t("手动指定魔搭仓库", "Use another ModelScope repository"),
      form,
    ),
  );

  async function verify(id: string, box: HTMLElement) {
    const n = ++check;
    box.append(
      el("p", "", t("正在比对权重元数据…", "Comparing weight metadata…")),
    );
    try {
      const result: ReturnType<typeof compare> = await send(
        "compare",
        repo,
        id,
      );
      if (n !== check || !box.isConnected) return;
      if (!result.count) throw Error("No comparable weights");
      box.replaceChildren(
        el(
          "p",
          result.count === result.equal ? "good" : "warn",
          icon(ShieldCheck, 15),
          t("根目录权重哈希匹配", "Matching top-level weight hashes") +
            " " +
            result.equal +
            "/" +
            result.count,
        ),
      );
      if (result.diff.length)
        box.append(
          el(
            "p",
            "warn",
            t("差异或缺失", "Different or missing") +
              " · " +
              result.diff.join(", "),
          ),
        );
    } catch {
      if (n === check)
        box.replaceChildren(
          el(
            "p",
            "",
            t(
              "无法完整核对权重，请检查仓库文件。",
              "Unable to verify all weights. Check the files.",
            ),
          ),
        );
    }
  }
  function present(hits: Hit[], custom: boolean) {
    const exact = hits.filter(
      (h) =>
        h.id.toLowerCase().split("/")[1] ===
        repo.id.toLowerCase().split("/")[1],
    );
    const select = el("select");
    select.setAttribute("aria-label", "ModelScope repository");
    const hint = el(
      "p",
      "",
      t(
        "发现多个同名仓库，请选择发布者。",
        "Multiple exact matches. Choose the publisher.",
      ),
    );
    const meta = el("div", "stack");
    const more = button(
      "link",
      () => options(hits, select.value),
      t("也显示名称不同的结果", "Include differently named results") +
        " (" +
        (hits.length - exact.length) +
        ")",
    );
    output.replaceChildren(hint, select, more, meta);
    function choose() {
      ++check;
      const hit = hits.find((h) => h.id === select.value);
      meta.replaceChildren();
      hint.hidden = !!hit || exact.length <= 1;
      picked(hit?.id || "");
      if (!hit) return;
      const desc = [
        hit.size > 0 ? (hit.size / 1e9).toFixed(2) + " GB" : "",
        hit.gated ? t("需授权", "Gated") : "",
        t(
          "魔搭默认版本，复制前请核对来源与文件。",
          "ModelScope default revision. Check origin and files.",
        ),
      ]
        .filter(Boolean)
        .join(" · ");
      meta.append(
        link(
          "https://modelscope.cn/" + repo.kind + "s/" + hit.id,
          hit.id,
          "target",
        ),
        el("p", "", desc),
      );
      if (repo.kind === "model" && (!repo.rev || repo.rev === "main")) {
        const box = el("div", "stack");
        meta.append(box);
        void verify(hit.id, box);
      }
    }
    function options(visible: Hit[], value: string) {
      select.replaceChildren(
        new Option(
          t(
            "请选择对应仓库，注意区分量化版",
            "Choose a repository, check for variants",
          ),
          "",
        ),
        ...visible.map((h) => new Option(h.id, h.id)),
      );
      select.value = value;
      more.hidden = visible.length === hits.length;
    }
    select.onchange = choose;
    options(
      exact.length ? exact : hits,
      custom ? hits[0]!.id : preferred(hits, repo.id),
    );
    choose();
  }
  async function lookup(manualId?: string, refresh = false, explicit = false) {
    const n = ++query;
    ++check;
    picked("");
    const status = el(
      "p",
      "",
      t(
        "检查公开状态并查找候选仓库…",
        "Checking public access and finding repositories…",
      ),
    );
    status.setAttribute("role", "status");
    output.replaceChildren(status);
    try {
      const hits: Hit[] = await send(
        explicit ? "public-search" : "find",
        repo,
        manualId,
        refresh,
      );
      if (n !== query || !section.isConnected) return;
      if (hits.length) present(hits, !!manualId);
      else
        status.textContent = t(
          "未找到候选，可手动指定公开仓库。",
          "No results. Enter a public repository below.",
        );
    } catch (e) {
      if (n !== query || !section.isConnected) return;
      const error = e instanceof Error ? e.message : "";
      if (error === "PRIVATE" || error === "HIDDEN") {
        status.textContent = t(
          "无法确认仓库公开可见，未向魔搭发送仓库名。",
          "Public access unconfirmed. No name sent to ModelScope.",
        );
        if (error === "PRIVATE")
          output.append(
            button(
              "link",
              () => lookup(undefined, true, true),
              t(
                "确认名称公开，发送仓库名到魔搭搜索",
                "Name is public. Send name to ModelScope",
              ),
            ),
          );
      } else
        status.textContent = t(
          "查询失败，请检查网络或仓库 ID 后重试。",
          "Lookup failed. Check your connection or repository ID.",
        );
    }
  }
  // Search starts only on a deliberate ModelScope selection.
  queueMicrotask(() => {
    if (section.isConnected) void lookup();
  });
  return section;
}
