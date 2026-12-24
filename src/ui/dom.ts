import {
  createElement,
  type IconNode,
  Check,
  Copy,
  ExternalLink,
  PackageOpen,
  FileCode2,
  CodeXml,
  Terminal,
} from "lucide";
export type T = (zh: string, en: string) => string;
type Child = string | Node;
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls = "",
  ...kids: Child[]
) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  node.append(...kids);
  return node;
}
export function icon(shape: IconNode, size = 16) {
  return createElement(shape, {
    width: size,
    height: size,
    "aria-hidden": "true",
  });
}
export function button(cls: string, click: () => void, ...kids: Child[]) {
  const result = el("button", cls, ...kids);
  result.type = "button";
  result.onclick = click;
  return result;
}
export function field(label: string, placeholder: string, value = "") {
  const input = el("input");
  input.value = value;
  input.placeholder = placeholder;
  input.spellcheck = false;
  input.setAttribute("aria-label", label);
  return input;
}
export function link(href: string, label: string, cls = "") {
  const node = el("a", cls, label, icon(ExternalLink, 12));
  node.href = href;
  node.target = "_blank";
  node.rel = "noopener noreferrer";
  return node;
}
export function details(cls: string, title: string, ...kids: Child[]) {
  const d = el("details", cls, el("summary", "", title), ...kids);
  d.open = true;
  return d;
}
export function code(t: T, title: string, value: string, primary = false) {
  const symbol = primary
    ? Terminal
    : title === "Python SDK"
      ? CodeXml
      : value.startsWith("python -m pip")
        ? PackageOpen
        : FileCode2;
  const caption = el("span", "", t("复制", "Copy"));
  caption.setAttribute("aria-live", "polite");
  let timer: number | undefined;
  const copy = button(
    "copy",
    async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(value);
        copy.dataset.status = "ok";
        caption.textContent = t("已复制", "Copied");
        copy.replaceChildren(icon(Check, 14), caption);
      } catch {
        copy.dataset.status = "err";
        caption.textContent = t("请手动复制", "Copy manually");
      }
      timer = window.setTimeout(() => {
        caption.textContent = t("复制", "Copy");
        copy.replaceChildren(icon(Copy, 14), caption);
        delete copy.dataset.status;
      }, 2000);
    },
    icon(Copy, 14),
    caption,
  );
  copy.title = caption.textContent + " · " + title;
  const pre = el("pre", "", value);
  pre.dir = "ltr";
  return el(
    "section",
    primary ? "code primary" : "code",
    el("div", "row", el("strong", "", icon(symbol), title), copy),
    pre,
  );
}
