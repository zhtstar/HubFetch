import { ArrowDownToLine } from "lucide";
import { api } from "../lib/api";
import { button, icon } from "../ui/dom";
import { mount } from "../ui/App";
import style from "../ui/style.css";
import { parseRepo, webPath } from "../lib/repo";

let current = "",
  host: HTMLElement | undefined,
  dispose = () => {};
function scan() {
  if (!api.runtime?.id) {
    clearInterval(timer);
    dispose();
    return;
  }
  if (current === location.href && host?.isConnected) return;
  dispose();
  dispose = () => {};
  current = location.href;
  const repo = parseRepo(current);
  if (!repo) return;
  const path = webPath(repo);
  const link = Array.from(
    document.querySelectorAll<HTMLAnchorElement>('a[href*="/tree/"]'),
  ).find(
    (a) =>
      a.pathname.startsWith(path + "/tree/") &&
      a.closest("header,nav,.tab-alternate"),
  );
  const heading =
    link?.closest("header")?.querySelector("h1") ||
    document.querySelector("header h1");
  if (!heading || !link) return;
  const element = document.createElement("hub-fetch");
  host = element;
  // Keep local folder names and settings out of the page's DOM.
  const shadow = element.attachShadow({ mode: "closed" });
  const sheet = document.createElement("style");
  sheet.textContent = style;
  const modal = document.createElement("dialog");
  modal.setAttribute("aria-label", "HubFetch");
  modal.onclick = (e) => {
    if (e.target === modal && e.clientX < modal.getBoundingClientRect().left)
      modal.close();
  };
  const launch = button("launch", () => {
    if (current !== location.href) return scan();
    if (!modal.childElementCount) void mount(modal, repo, () => modal.close());
    modal.showModal();
  });
  launch.title = "HubFetch";
  launch.setAttribute("aria-haspopup", "dialog");
  function label(value: unknown) {
    const en =
      typeof value === "boolean" ? value : !navigator.language.startsWith("zh");
    launch.replaceChildren(
      icon(ArrowDownToLine, 15),
      repo?.kind === "dataset"
        ? en
          ? "Download dataset"
          : "下载数据集"
        : en
          ? "Download model"
          : "下载模型",
    );
  }
  label(undefined);
  void api.storage.local.get("en").then((v) => label(v.en));
  function change(
    values: Record<string, browser.storage.StorageChange>,
    area: string,
  ) {
    if (area !== "local") return;
    if (values.en) label(values.en.newValue);
    if (values.msConsent) modal.dispatchEvent(new Event("consentchange"));
  }
  api.storage.onChanged.addListener(change);
  shadow.append(sheet, launch, modal);
  heading.append(element);
  const dark = () =>
    element.classList.toggle(
      "night",
      [document.documentElement, document.body].some(
        (el) => el.classList.contains("dark") || el.dataset.theme === "dark",
      ),
    );
  const observer = new MutationObserver(dark);
  for (const el of [document.documentElement, document.body])
    observer.observe(el, {
      attributes: true,
      attributeFilter: ["class", "data-theme"],
    });
  dark();
  dispose = () => {
    observer.disconnect();
    modal.close();
    element.remove();
    host = undefined;
    if (api.runtime?.id) api.storage.onChanged.removeListener(change);
  };
}
const timer = setInterval(scan, 750);
scan();
