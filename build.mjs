import { build } from "esbuild";
import { mkdir, cp, readFile, writeFile } from "node:fs/promises";
import { watch } from "node:fs";
const hosts = ["https://huggingface.co/*", "https://hf-mirror.com/*"];
const icons = Object.fromEntries(
  [16, 32, 48, 96, 128].map((n) => [n, "icon/" + n + ".png"]),
);
async function compile() {
  const { version } = JSON.parse(
    await readFile("package.json", "utf8"),
  );
  const { outputFiles } = await build({
    entryPoints: {
      background: "src/entrypoints/background.ts",
      popup: "src/entrypoints/popup/main.ts",
      "content-scripts/content": "src/entrypoints/content.ts",
    },
    outdir: ".",
    absWorkingDir: process.cwd(),
    bundle: true,
    write: false,
    format: "iife",
    charset: "utf8",
    target: ["chrome116", "firefox142"],
    loader: { ".css": "text" },
    legalComments: "inline",
  });
  for (const firefox of [false, true]) {
    const dir = firefox ? "dist/firefox-mv3" : "dist/chrome-mv3";
    const manifest = {
      manifest_version: 3,
      name: "HubFetch",
      default_locale: "en",
      description: "__MSG_description__",
      version,
      icons,
      permissions: ["storage"],
      host_permissions: [...hosts, "https://modelscope.cn/*"],
      action: { default_title: "HubFetch", default_popup: "popup.html" },
      content_scripts: [{ matches: hosts, js: ["content-scripts/content.js"] }],
      ...(firefox
        ? {
            background: { scripts: ["background.js"] },
            browser_specific_settings: {
              gecko: {
                id: "hubfetch@zhtstar.github.io",
                strict_min_version: "142.0",
                data_collection_permissions: {
                  required: ["none"],
                  optional: [
                    "websiteContent",
                    "searchTerms",
                    "browsingActivity",
                  ],
                },
              },
            },
          }
        : {
            minimum_chrome_version: "116",
            background: { service_worker: "background.js" },
          }),
    };
    await mkdir(dir + "/content-scripts", { recursive: true });
    await cp("public/icon", dir + "/icon", { recursive: true });
    await cp("public/_locales", dir + "/_locales", { recursive: true });
    for (const [src, name] of [
      ["src/entrypoints/popup/index.html", "popup.html"],
      ["src/ui/style.css", "popup.css"],
      ["LICENSE", "LICENSE.txt"],
      ["node_modules/lucide/LICENSE", "LUCIDE-LICENSE.txt"],
    ])
      await cp(src, dir + "/" + name);
    for (const f of outputFiles) {
      if (/\.innerHTML\s*=|\.outerHTML\s*=|\.insertAdjacentHTML\(/.test(f.text))
        throw Error("HTML sink in " + f.path);
      await writeFile(
        dir + "/" + f.path.slice(process.cwd().length + 1),
        f.contents,
      );
    }
    await writeFile(
      dir + "/manifest.json",
      JSON.stringify(manifest, null, 2) + "\n",
    );
    console.log(dir, version);
  }
}
await compile();
if (process.argv.includes("--watch")) {
  let timer;
  watch("src", { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(() => compile().catch(console.error), 100);
  });
}
