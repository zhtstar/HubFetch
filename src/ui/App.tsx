import { useEffect, useState } from "react";
import {
  ArrowDownToLine,
  Globe2,
  Layers3,
  Smile,
  PackageOpen,
  CodeXml,
  Check,
  Copy,
  Box,
  Database,
  Folder,
  Languages,
  Terminal,
  ChevronRight,
  X,
  FileCode2,
  GitBranch,
  Info,
  ArrowLeft,
  ExternalLink,
} from "lucide-react";
import { parseRepo, type Kind, type Repo, type Source } from "../lib/repo";
import { commands, type Shell } from "../lib/commands";
import { Scope } from "./Scope";
type T = (zh: string, en: string) => string;
const sources = [
  ["hf", "Hugging Face"],
  ["mirror", "HF-Mirror"],
  ["ms", "ModelScope"],
] as const;
function Code({
  title,
  value,
  t,
  primary = false,
}: {
  title: string;
  value: string;
  t: T;
  primary?: boolean;
}) {
  const [status, set] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      set("ok");
    } catch {
      set("err");
    }
    setTimeout(() => set(""), 2000);
  }
  return (
    <section className={primary ? "code primary" : "code"}>
      <div className="row">
        <strong>
          {primary ? (
            <Terminal size={16} />
          ) : title === "Python SDK" ? (
            <CodeXml size={16} />
          ) : value.startsWith("python -m pip") ? (
            <PackageOpen size={16} />
          ) : (
            <FileCode2 size={15} />
          )}
          {title}
        </strong>
        <button
          className="copy"
          data-status={status}
          title={t("复制", "Copy") + " · " + title}
          onClick={copy}
        >
          {status === "ok" ? <Check size={14} /> : <Copy size={14} />}
          <span aria-live="polite">
            {status === "ok"
              ? t("已复制", "Copied")
              : status === "err"
                ? t("请手动复制", "Copy manually")
                : t("复制", "Copy")}
          </span>
        </button>
      </div>
      <pre dir="ltr">{value}</pre>
    </section>
  );
}
function Panel({ repo, t }: { repo: Repo; t: T }) {
  const [source, change] = useState<Source>(repo.mirror ? "mirror" : "hf"),
    [shell, setShell] = useState<Shell>("bash"),
    [ms, setMs] = useState("");
  const [single, scope] = useState(!!repo.file),
    [file, setFile] = useState(repo.file || ""),
    [folder, setFolder] = useState("./"),
    [dir, edit] = useState("./" + repo.id.split("/")[1]);
  const name = repo.id.split("/")[1]!,
    msMode = source === "ms";
  const prefix = "dir_" + repo.kind;
  useEffect(() => {
    browser.storage.local.get(["shell", prefix]).then((v) => {
      if (v.shell) setShell(v.shell as Shell);
      if (typeof v[prefix] === "string") {
        setFolder(v[prefix]);
        edit(v[prefix] + name);
      }
    });
  }, [repo]);
  const download = commands(
    msMode ? { id: ms, kind: repo.kind } : repo,
    source,
    shell,
    dir.trim(),
    single ? file.trim() : "",
  );
  const enabled = !msMode || !!ms;
  const newPrefix =
    dir.endsWith("/" + name) || dir.endsWith("\\" + name)
      ? dir.slice(0, -name.length)
      : "";
  return (
    <>
      <div className="repo">
        <div className="badge">
          {repo.kind === "model" ? <Box /> : <Database />}
        </div>
        <div>
          <small>
            {repo.kind === "model"
              ? t("模型", "Model")
              : t("数据集", "Dataset")}
            {repo.rev ? " · " + repo.rev : ""}
          </small>
          <div className="id">
            <span>
              {repo.id.split("/")[0]}
              <wbr />/
            </span>
            {name}
          </div>
        </div>
      </div>
      <nav aria-label={t("下载渠道", "Download source")}>
        {sources.map(([key, label]) => (
          <button
            title={
              key === "ms"
                ? t(
                    "检查公开状态并向魔搭查询公开仓库名",
                    "Check public status and search ModelScope by public name",
                  )
                : label
            }
            key={key}
            aria-pressed={source === key}
            onClick={() => {
              if (key !== source) {
                setMs("");
                change(key);
              }
            }}
          >
            {key === "hf" ? (
              <Smile size={17} />
            ) : key === "mirror" ? (
              <Globe2 size={16} />
            ) : (
              <Layers3 size={16} />
            )}
            {label}
          </button>
        ))}
      </nav>
      <main>
        {source === "mirror" && (
          <div className="notice">
            <Info size={16} />
            {t(
              "仅用于公开资源。hf 命令临时切换镜像，不自动发送令牌。",
              "Use this third-party mirror for public files only. The hf command temporarily disables implicit tokens.",
            )}
          </div>
        )}
        {msMode && <Scope repo={repo} t={t} onPick={setMs} />}
        {enabled && (
          <>
            <div className="row choices">
              <strong>{t("下载范围", "Download")}</strong>
              <div className="segment">
                {[false, true].map((v) => (
                  <button
                    key={String(v)}
                    aria-pressed={single === v}
                    onClick={() => scope(v)}
                  >
                    {v ? t("单个文件", "One file") : t("完整仓库", "Full repo")}
                  </button>
                ))}
              </div>
            </div>
            {single && (
              <input
                aria-label="File path"
                value={file}
                onChange={(e) => setFile(e.target.value)}
                placeholder={t(
                  "仓库中的文件路径，如 README.md",
                  "File path, e.g. README.md",
                )}
              />
            )}
            <div className="row">
              <strong>{t("终端环境", "Terminal")}</strong>
              <select
                aria-label="Terminal"
                value={shell}
                onChange={(e) => {
                  setShell(e.target.value as Shell);
                  browser.storage.local.set({ shell: e.target.value });
                }}
              >
                <option value="bash">Linux / macOS · Bash / Zsh</option>
                <option value="ps">Windows · PowerShell</option>
                <option value="cmd">Windows · CMD</option>
              </select>
            </div>
            <div>
              <div className="row label">
                <strong>{t("保存目录", "Destination")}</strong>
                {newPrefix && folder !== newPrefix ? (
                  <button
                    className="link"
                    onClick={() => {
                      setFolder(newPrefix);
                      browser.storage.local.set({ [prefix]: newPrefix });
                    }}
                  >
                    {t("记住父目录", "Save parent folder")}
                  </button>
                ) : (
                  <button
                    className="link"
                    onClick={() => {
                      edit("./" + name);
                      setFolder("./");
                      browser.storage.local.remove(prefix);
                    }}
                  >
                    {t("重置", "Reset")}
                  </button>
                )}
              </div>
              <label className="field">
                <Folder size={16} />
                <input
                  aria-label="Destination"
                  spellCheck={false}
                  value={dir}
                  placeholder={t(
                    "留空使用默认缓存",
                    "Leave blank for default cache",
                  )}
                  onChange={(e) => edit(e.target.value)}
                />
              </label>
            </div>
            {!download || (single && !file.trim()) ? (
              <div className="notice" role="alert">
                {t(
                  "请检查目录、版本和文件路径。请勿使用特殊命令字符或上级路径。",
                  "Check folder, revision and filename. Avoid shell operators and parent paths.",
                )}
              </div>
            ) : (
              <>
                <Code
                  key={download.cli}
                  primary
                  title={t("命令行下载", "Download command")}
                  value={download.cli}
                  t={t}
                />
                <Code
                  title={t(
                    "首次使用 · 安装依赖",
                    "First run · Install dependencies",
                  )}
                  value={download.install}
                  t={t}
                />
                <Code
                  key={download.sdk}
                  title="Python SDK"
                  value={download.sdk}
                  t={t}
                />
                <section className="git">
                  <strong>
                    <GitBranch size={17} />
                    {t("Git 下载", "Git download")}
                  </strong>
                  {download.git ? (
                    <>
                      {source === "mirror" && (
                        <p className="warn">
                          {t(
                            "Git 请求可能跳转到 huggingface.co。无法直连时，请使用上方镜像命令行或 Python SDK。",
                            "Git may redirect to huggingface.co. If unreachable, use the mirror CLI or Python SDK above.",
                          )}
                        </p>
                      )}
                      <p>
                        {t(
                          "请先安装 Git 和 Git LFS。初始化后，任选一种克隆方式，目标目录应为空或尚未创建。",
                          "Install Git and Git LFS first. After setup, choose one clone command and use a new or empty folder.",
                        )}
                      </p>
                      <Code
                        title={t("初始化 Git LFS", "Initialize Git LFS")}
                        value={download.git.install}
                        t={t}
                      />
                      <Code
                        key={download.git.clone}
                        title={t("克隆完整仓库", "Clone repository")}
                        value={download.git.clone}
                        t={t}
                      />
                      <Code
                        key={download.git.skip}
                        title={t(
                          "克隆时跳过 LFS 大文件",
                          "Clone without LFS files",
                        )}
                        value={download.git.skip}
                        t={t}
                      />
                      <p>
                        {t(
                          "跳过后仅保留 LFS 指针。需要大文件时，在克隆目录中运行 git lfs pull。",
                          "Skipping leaves LFS pointers. Run git lfs pull inside the cloned folder to fetch the files later.",
                        )}
                      </p>
                    </>
                  ) : (
                    <p>
                      {single
                        ? t(
                            "Git 克隆整个仓库。只需一个文件时，请使用上方命令。切换到“完整仓库”可查看 Git 命令。",
                            "Git clones the repository. Use the commands above for one file or switch to Full repo for Git.",
                          )
                        : t(
                            "当前版本为提交或特殊引用，请使用上方命令精确下载该版本。",
                            "For this commit or special ref, use the commands above to preserve the revision.",
                          )}
                    </p>
                  )}
                </section>
              </>
            )}
          </>
        )}
        <details open className="more guide">
          <summary>
            <ChevronRight size={16} />
            {t("操作指引", "Quick guide")}
          </summary>
          <p>
            {t(
              "选择执行下载的服务器终端，首次使用时先安装依赖。复制命令到服务器运行，插件不会自动下载文件。",
              "Pick the server shell, install dependencies once, then paste the command into that terminal. No files are downloaded by this extension.",
            )}
          </p>
          <p>
            {t(
              "选择 ModelScope 会先检查当前仓库的公开状态，再向魔搭发送公开仓库名称。候选并不代表官方发布，魔搭不会沿用 HF 分支。",
              "HubFetch checks whether this repository is public before sending the public name to ModelScope. Check the uploader and default branch.",
            )}
          </p>
        </details>
      </main>
    </>
  );
}
export function App({
  initial,
  close,
}: {
  initial?: Repo;
  close?: () => void;
}) {
  const [en, language] = useState(navigator.language.startsWith("en")),
    [repo, open] = useState(initial),
    [input, type] = useState(""),
    [kind, choose] = useState<Kind>("model");
  useEffect(() => {
    browser.storage.local.get("en").then((v) => {
      if (typeof v.en === "boolean") language(v.en);
    });
  }, []);
  const t: T = (zh, eng) => (en ? eng : zh);
  const parsed = parseRepo(input, kind);
  return (
    <div className="app">
      <header>
        <div className="brand">
          <span>
            <ArrowDownToLine size={20} strokeWidth={2.4} />
          </span>
          HubFetch
        </div>
        <div className="tools">
          <button
            title={t("English", "中文")}
            onClick={() => {
              language(!en);
              browser.storage.local.set({ en: !en });
            }}
          >
            <Languages size={16} />
            {en ? "中" : "EN"}
          </button>
          {close ? (
            <button aria-label="Close" onClick={close}>
              <X size={20} />
            </button>
          ) : (
            repo && (
              <button onClick={() => open(undefined)}>
                <ArrowLeft size={16} />
                {t("返回", "Back")}
              </button>
            )
          )}
        </div>
      </header>
      {repo ? (
        <Panel repo={repo} t={t} />
      ) : (
        <main className="start">
          <h1>{t("生成下载命令", "Get download commands")}</h1>
          <p>
            {t(
              "粘贴 Hugging Face 或 HF-Mirror 链接，或选择类型并输入仓库 ID。",
              "Paste a Hugging Face or HF-Mirror URL, or choose a type and enter an ID.",
            )}
          </p>
          <div className="segment">
            {(["model", "dataset"] as const).map((k) => (
              <button
                key={k}
                aria-pressed={(parsed?.kind || kind) === k}
                onClick={() => choose(k)}
              >
                {k === "model" ? t("模型", "Model") : t("数据集", "Dataset")}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (parsed) open(parsed);
            }}
          >
            <input
              autoFocus
              aria-label="Hugging Face ID"
              placeholder="Qwen/Qwen3-8B"
              value={input}
              onChange={(e) => type(e.target.value)}
            />
            <button disabled={!parsed} className="solid">
              {t("生成", "Generate")}
              <ChevronRight size={15} />
            </button>
          </form>
          {input && !parsed && (
            <p role="alert">
              {t(
                "请输入 Hugging Face、HF-Mirror 仓库链接或用户名/名称。",
                "Enter a valid HF or HF-Mirror URL or owner/name.",
              )}
            </p>
          )}
        </main>
      )}
      <footer>
        <a
          href="https://github.com/zhtstar/HubFetch"
          target="_blank"
          rel="noreferrer"
        >
          HubFetch v{browser.runtime.getManifest().version}
          <ExternalLink size={12} />
        </a>
        <span>
          {t("仅生成命令 · 本地运行", "Commands only · Runs locally")}
        </span>
      </footer>
    </div>
  );
}
