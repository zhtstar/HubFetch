import { createRoot } from "react-dom/client";
import { ArrowDownToLine } from "lucide-react";
import { App } from "../ui/App";
import style from "../ui/style.css?inline";
import { parseRepo, webPath } from "../lib/repo";

export default defineContentScript({
  matches: ["https://huggingface.co/*", "https://hf-mirror.com/*"],
  main(ctx) {
    let current = "",
      remove = () => {},
      host: HTMLElement | undefined;
    function scan() {
      const repo = parseRepo(location.href);
      if (!repo || current !== location.href || !host?.isConnected) {
        remove();
        remove = () => {};
        current = location.href;
      } else return;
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
      host = document.createElement("hub-fetch");
      const shadow = host.attachShadow({ mode: "open" });
      const sheet = document.createElement("style");
      sheet.textContent = style;
      const mount = document.createElement("span");
      const modal = document.createElement("dialog");
      modal.setAttribute("aria-label", "HubFetch");
      modal.addEventListener("click", (e) => {
        if (
          e.target === modal &&
          e.clientX < modal.getBoundingClientRect().left
        )
          modal.close();
      });
      shadow.append(sheet, mount, modal);
      heading.append(host);
      const trigger = createRoot(mount),
        panel = createRoot(modal);
      const render = (en: boolean) =>
        trigger.render(
          <button
            type="button"
            className="launch"
            aria-haspopup="dialog"
            title="HubFetch"
            onClick={() => {
              if (location.href !== current) return scan();
              panel.render(<App initial={repo} close={() => modal.close()} />);
              modal.showModal();
            }}
          >
            <ArrowDownToLine size={15} strokeWidth={2.1} />
            {repo.kind === "dataset"
              ? en
                ? "Download dataset"
                : "下载数据集"
              : en
                ? "Download model"
                : "下载模型"}
          </button>,
        );
      const dark = () =>
        host?.classList.toggle(
          "night",
          document.documentElement.classList.contains("dark") ||
            document.body.classList.contains("dark") ||
            document.documentElement.dataset.theme === "dark" ||
            document.body.dataset.theme === "dark",
        );
      dark();
      const obs = new MutationObserver(dark);
      obs.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class", "data-theme"],
      });
      obs.observe(document.body, {
        attributes: true,
        attributeFilter: ["class", "data-theme"],
      });
      let alive = true;
      const update = () =>
        browser.storage.local.get("en").then((v) => {
          if (alive)
            render(
              typeof v.en === "boolean"
                ? v.en
                : navigator.language.startsWith("en"),
            );
        });
      update();
      const change = (v: Record<string, unknown>) => {
        if (v.en) update();
      };
      browser.storage.onChanged.addListener(change);
      remove = () => {
        alive = false;
        obs.disconnect();
        browser.storage.onChanged.removeListener(change);
        modal.close();
        panel.unmount();
        trigger.unmount();
        host?.remove();
        host = undefined;
      };
    }
    scan();
    ctx.setInterval(scan, 750);
    ctx.onInvalidated(() => remove());
  },
});
