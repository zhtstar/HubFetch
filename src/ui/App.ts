import {
  ArrowDownToLine,
  Globe2,
  Layers3,
  Smile,
  Box,
  Database,
  Folder,
  Languages,
  ChevronRight,
  X,
  GitBranch,
  Info,
  ArrowLeft,
} from "lucide";
import { api, firefox, optionalData } from "../lib/api";
import { parseRepo, type Kind, type Repo, type Source } from "../lib/repo";
import { commands, type Shell } from "../lib/commands";
import { scope } from "./Scope";
import { button, el, field, details, link, icon, code, type T } from "./dom";
const project = "https://github.com/zhtstar/HubFetch";
const sources = [
  ["hf", "Hugging Face", Smile],
  ["mirror", "HF-Mirror", Globe2],
  ["ms", "ModelScope", Layers3],
] as const;
const setPressed = (node: HTMLElement, on: boolean) =>
  node.setAttribute("aria-pressed", String(on));

function renderCommands(
  out: HTMLElement,
  t: T,
  r: Repo,
  source: Source,
  shell: Shell,
  dir: string,
  single: boolean,
  path: string,
) {
  const c = commands(r, source, shell, dir.trim(), single ? path : "");
  if (!c || (single && !path.trim())) {
    const msg = el(
      "div",
      "notice",
      t(
        "请检查目录、版本和文件路径。请勿使用特殊命令字符或上级路径。",
        "Check folder, revision and filename. Avoid shell operators and parent paths.",
      ),
    );
    msg.setAttribute("role", "alert");
    out.replaceChildren(msg);
    return;
  }
  const git = el(
    "section",
    "git",
    el("strong", "", icon(GitBranch, 17), t("Git 下载", "Git download")),
  );
  out.replaceChildren(
    code(t, t("命令行下载", "Download command"), c.cli, true),
    code(
      t,
      t("首次使用 · 安装依赖", "First run · Install dependencies"),
      c.install,
    ),
    code(t, "Python SDK", c.sdk),
    git,
  );
  if (!c.git) {
    git.append(
      el(
        "p",
        "",
        single
          ? t(
              "Git 克隆整个仓库。切换到“完整仓库”可查看 Git 命令。",
              "Git clones the repository. Switch to Full repo for Git.",
            )
          : t(
              "请用上方命令下载指定提交或特殊引用。",
              "Use the commands above to preserve this commit or ref.",
            ),
      ),
    );
    return;
  }
  if (source === "mirror")
    git.append(
      el(
        "p",
        "warn",
        t(
          "Git 可能跳转到 huggingface.co。无法直连时请使用上方镜像命令行或 SDK。",
          "Git may redirect to huggingface.co. If unreachable, use the mirror CLI or SDK.",
        ),
      ),
    );
  git.append(
    el(
      "p",
      "",
      t(
        "请先安装 Git 和 Git LFS。初始化后任选一种克隆方式，使用新目录或空目录。",
        "Install Git and Git LFS. After setup, choose one clone command and use a new or empty folder.",
      ),
    ),
    code(t, t("初始化 Git LFS", "Initialize Git LFS"), c.git.install),
    code(t, t("克隆完整仓库", "Clone repository"), c.git.clone),
    code(t, t("克隆时跳过 LFS 大文件", "Clone without LFS files"), c.git.skip),
    el(
      "p",
      "",
      t(
        "跳过后仅保留 LFS 指针。需要大文件时，在克隆目录中运行 git lfs pull。",
        "Skipping leaves LFS pointers. Run git lfs pull inside the clone to fetch files later.",
      ),
    ),
  );
}

export async function mount(
  root: HTMLElement,
  initial?: Repo,
  close?: () => void,
) {
  const pref = await api.storage.local.get([
    "en",
    "shell",
    "dir_dataset",
    "dir_model",
    "msConsent",
  ]);
  let en =
    typeof pref.en === "boolean"
      ? pref.en
      : !navigator.language.startsWith("zh");
  const t: T = (zh, eng) => (en ? eng : zh);
  let repo = initial,
    kind: Kind = "model",
    raw = "",
    source: Source = "hf",
    single = false,
    file = "",
    dir = "",
    folder = "",
    name = "",
    shell: Shell =
      pref.shell === "ps" || pref.shell === "cmd" ? pref.shell : "bash";
  function start(r: Repo) {
    repo = r;
    source = r.mirror ? "mirror" : "hf";
    single = !!r.file;
    file = r.file || "";
    const saved = pref["dir_" + r.kind];
    folder = typeof saved === "string" ? saved : "./";
    name = r.id.split("/")[1]!;
    dir = folder + name;
  }
  function enter() {
    const input = field("Hugging Face ID", "Qwen/Qwen3-8B", raw);
    const go = button(
      "solid",
      () => {},
      t("生成", "Generate"),
      icon(ChevronRight, 15),
    );
    go.type = "submit";
    const form = el("form", "", input, go);
    const error = el(
      "p",
      "warn",
      t(
        "请输入有效的仓库链接或用户名/名称。",
        "Enter a valid repository URL or owner/name.",
      ),
    );
    const segment = el("div", "segment");
    const types = ["model", "dataset"] as const;
    for (const k of types)
      segment.append(
        button(
          "",
          () => {
            kind = k;
            update();
          },
          k === "model" ? t("模型", "Model") : t("数据集", "Dataset"),
        ),
      );
    function update() {
      raw = input.value;
      const parsed = parseRepo(raw, kind);
      go.disabled = !parsed;
      error.hidden = !raw || !!parsed;
      Array.from(segment.children).forEach((item, i) =>
        setPressed(item as HTMLElement, (parsed?.kind || kind) === types[i]),
      );
    }
    input.oninput = update;
    update();
    form.onsubmit = (e) => {
      e.preventDefault();
      const r = parseRepo(raw, kind);
      if (r) {
        start(r);
        render();
      }
    };
    queueMicrotask(() => input.focus());
    return el(
      "main",
      "start",
      el("h1", "", t("生成下载命令", "Get download commands")),
      el(
        "p",
        "",
        t(
          "粘贴 Hugging Face 或 HF-Mirror 链接，或选择类型并输入仓库 ID。",
          "Paste a Hugging Face or HF-Mirror URL, or choose a type and enter an ID.",
        ),
      ),
      segment,
      form,
      error,
    );
  }
  function panel(r: Repo) {
    const heading = el(
      "div",
      "repo",
      el("div", "badge", icon(r.kind === "model" ? Box : Database, 24)),
      el(
        "div",
        "",
        el(
          "small",
          "",
          (r.kind === "model" ? t("模型", "Model") : t("数据集", "Dataset")) +
            (r.rev ? " · " + r.rev : ""),
        ),
        el("div", "id", el("span", "", r.id.split("/")[0]!, "/"), name),
      ),
    );
    const nav = el("nav");
    nav.setAttribute("aria-label", t("下载渠道", "Download source"));
    const main = el("main"),
      output = el("div", "command-list"),
      options = el("div", "options"),
      destination = field(
        "Destination",
        t("留空使用默认缓存", "Leave blank for default cache"),
        dir,
      ),
      filename = field(
        "File path",
        t("仓库中的文件路径，如 README.md", "Path, e.g. README.md"),
        file,
      );
    let target = "";
    function generate() {
      const pending = source === "ms" && !target;
      options.hidden = pending;
      output.hidden = pending;
      if (pending) {
        output.replaceChildren();
        return;
      }
      renderCommands(
        output,
        t,
        source === "ms" ? { kind: r.kind, id: target } : r,
        source,
        shell,
        dir,
        single,
        file,
      );
    }
    const choices = el("div", "segment");
    const range = () => {
      Array.from(choices.children).forEach((item, i) =>
        setPressed(item as HTMLElement, Boolean(i) === single),
      );
      filename.hidden = !single;
      generate();
    };
    for (const v of [false, true])
      choices.append(
        button(
          "",
          () => {
            single = v;
            range();
          },
          v ? t("单个文件", "One file") : t("完整仓库", "Full repo"),
        ),
      );
    filename.oninput = () => {
      file = filename.value;
      generate();
    };
    const term = el("select");
    term.setAttribute("aria-label", "Terminal");
    term.append(
      new Option("Linux / macOS · Bash / Zsh", "bash"),
      new Option("Windows · PowerShell", "ps"),
      new Option("Windows · CMD", "cmd"),
    );
    term.value = shell;
    term.onchange = () => {
      shell = term.value as Shell;
      void api.storage.local.set({ shell });
      generate();
    };
    const label = el("div", "row label");
    function refreshDir() {
      const key = "dir_" + r.kind;
      const parent =
        dir.endsWith("/" + name) || dir.endsWith("\\" + name)
          ? dir.slice(0, -name.length)
          : "";
      const save = parent && folder !== parent && commands(r, "hf", shell, dir);
      label.replaceChildren(
        el("strong", "", t("保存目录", "Destination")),
        button(
          "link",
          () => {
            if (save) {
              folder = parent;
              pref[key] = folder;
              void api.storage.local.set({ [key]: folder });
            } else {
              folder = "./";
              dir = folder + name;
              destination.value = dir;
              delete pref[key];
              void api.storage.local.remove(key);
            }
            refreshDir();
            generate();
          },
          save ? t("记住父目录", "Save parent folder") : t("重置", "Reset"),
        ),
      );
    }
    destination.oninput = () => {
      dir = destination.value;
      refreshDir();
      generate();
    };
    refreshDir();
    options.append(
      el(
        "div",
        "row choices",
        el("strong", "", t("下载范围", "Download")),
        choices,
      ),
      filename,
      el("div", "row", el("strong", "", t("终端环境", "Terminal")), term),
      el("div", "", label, el("label", "field", icon(Folder), destination)),
    );
    const guide = details(
      "more guide",
      t("操作指引", "Quick guide"),
      el(
        "p",
        "",
        t(
          "选择执行下载的服务器终端，先安装依赖，再复制命令到服务器运行。插件不会自动下载文件。",
          "Pick the server shell, install dependencies once and run the command there. HubFetch never runs it.",
        ),
      ),
      el(
        "p",
        "",
        t(
          "魔搭使用自己的默认版本。请核对上传者和文件，切换渠道时建议使用不同目录。",
          "ModelScope uses its own default revision. Check the publisher and files. Use separate folders for different sources.",
        ),
      ),
    );
    function channel() {
      for (const [i, item] of Array.from(nav.children).entries())
        setPressed(item as HTMLElement, sources[i]?.[0] === source);
      main.replaceChildren();
      target = "";
      if (source === "mirror")
        main.append(
          el(
            "div",
            "notice",
            icon(Info),
            t(
              "仅用于公开资源。hf 命令临时切换镜像并关闭隐式令牌。",
              "Use the mirror for public files only. The hf command temporarily disables implicit tokens.",
            ),
          ),
        );
      if (source === "ms") {
        if (pref.msConsent === true) {
          main.append(
            scope(r, t, (id) => {
              target = id;
              generate();
            }),
            button(
              "link",
              async () => {
                await api.runtime.sendMessage({
                  app: "HubFetch",
                  op: "disable",
                });
                if (pref.msConsent) {
                  pref.msConsent = false;
                  channel();
                }
              },
              t(
                "关闭魔搭联网查询并清除缓存",
                "Disable lookups and clear cache",
              ),
            ),
          );
        } else {
          const allow = button(
            "solid",
            async () => {
              allow.disabled = true;
              try {
                if (firefox) {
                  if (close) {
                    const result = await api.runtime.sendMessage({
                      app: "HubFetch",
                      op: "permission-page",
                    });
                    if (!result?.opened) throw Error("permission");
                    allow.disabled = false;
                    return;
                  }
                  if (!(await api.permissions.request(optionalData))) {
                    allow.disabled = false;
                    return;
                  }
                }
                await api.storage.local.set({ msConsent: true });
                pref.msConsent = true;
                if (allow.isConnected && source === "ms") channel();
              } catch {
                allow.textContent = t(
                  "无法保存，请重试",
                  "Unable to save. Retry",
                );
                allow.disabled = false;
              }
            },
            firefox && close
              ? t("打开授权页", "Open permissions")
              : t("允许并查询", "Allow and search"),
          );
          const cancel = button(
            "link",
            () => {
              source = r.mirror ? "mirror" : "hf";
              channel();
            },
            t("暂不允许", "Not now"),
          );
          main.append(
            el(
              "section",
              "scope",
              el(
                "strong",
                "",
                t("允许联网查找魔搭仓库？", "Allow ModelScope lookups?"),
              ),
              el(
                "p",
                "",
                t(
                  "仅在选择此渠道时，向来源站点核对仓库 ID，向魔搭发送公开仓库名，并查询文件信息。镜像可能转到官网。选择会保存在本机，可随时关闭。",
                  "On this tab only, check the ID at the source, send the public name to ModelScope and compare file metadata. Mirrors may redirect to HF. You can revoke this saved choice.",
                ),
              ),
              el("div", "row", allow, cancel),
            ),
          );
        }
      }
      main.append(options, output, guide);
      range();
    }
    for (const [key, title, shape] of sources)
      nav.append(
        button(
          "",
          () => {
            if (source !== key) {
              source = key;
              channel();
              root.scrollTop = 0;
              if (!close) window.scrollTo(0, 0);
            }
          },
          icon(shape),
          title,
        ),
      );
    const consentChanged = async () => {
      const v = await api.storage.local.get("msConsent");
      const enabled = v.msConsent === true;
      if (!heading.isConnected || enabled === (pref.msConsent === true)) return;
      pref.msConsent = enabled;
      if (source === "ms") {
        if (enabled && !(root as HTMLDialogElement).open) {
          source = r.mirror ? "mirror" : "hf";
        }
        channel();
      }
    };
    if (close)
      root.addEventListener("consentchange", consentChanged, {
        signal: listeners.signal,
      });
    channel();
    return [heading, nav, main];
  }
  let listeners = new AbortController();
  function render() {
    listeners.abort();
    listeners = new AbortController();
    const lang = button(
      "",
      () => {
        en = !en;
        void api.storage.local.set({ en });
        render();
      },
      icon(Languages),
      en ? "中" : "EN",
    );
    lang.title = t("English", "中文");
    const tools = el("div", "tools", lang);
    if (close) {
      const x = button("", close, icon(X, 20));
      x.setAttribute("aria-label", "Close");
      tools.append(x);
    } else if (repo)
      tools.append(
        button(
          "",
          () => {
            repo = undefined;
            render();
          },
          icon(ArrowLeft),
          t("返回", "Back"),
        ),
      );
    const header = el(
      "header",
      "",
      el("div", "brand", el("span", "", icon(ArrowDownToLine, 20)), "HubFetch"),
      tools,
    );
    const footer = el(
      "footer",
      "",
      link(project, "HubFetch v" + api.runtime.getManifest().version),
      link(project + "/blob/main/PRIVACY.md", t("隐私说明", "Privacy")),
    );
    const app = el(
      "div",
      "app",
      header,
      ...(repo ? panel(repo) : [enter()]),
      footer,
    );
    app.lang = en ? "en" : "zh-CN";
    root.replaceChildren(app);
  }
  if (initial) start(initial);
  if (!close && firefox && location.hash === "#permission") {
    document.body.classList.add("consent");
    const note = el(
      "p",
      "",
      t(
        "仅在选择魔搭时向来源站点确认仓库并向魔搭发送公开仓库名、手动输入的魔搭 ID 和文件信息查询。可随时在插件中关闭。",
        "Only on ModelScope selection, verify the source ID, search by public name or entered ModelScope ID and request file metadata. You can opt out at any time.",
      ),
    );
    const grant = button(
      "solid",
      async () => {
        try {
          if (!(await api.permissions.request(optionalData))) return;
          await api.storage.local.set({ msConsent: true });
          note.textContent = t(
            "已授权。可关闭此页并返回仓库。",
            "Permission granted. Return to your repository.",
          );
          grant.remove();
        } catch {
          note.textContent = t(
            "未能完成授权，请重试。",
            "Could not enable lookups. Try again.",
          );
        }
      },
      t("允许魔搭查询", "Allow ModelScope lookups"),
    );
    root.replaceChildren(
      el(
        "main",
        "app",
        el("h1", "", "HubFetch · ModelScope"),
        note,
        grant,
        link(project + "/blob/main/PRIVACY.md", t("隐私说明", "Privacy")),
      ),
    );
    return;
  }
  render();
}
