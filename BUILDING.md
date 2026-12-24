# HubFetch 0.1.3 · Build and review

Use a clean source checkout or extract the review source ZIP into an empty directory. Tested on Windows with Node.js 24.14.0 and npm 11.9.0. Run in the directory containing package-lock.json. Use the public npm registry and include development dependencies and platform-specific optional packages.

```sh
npm ci --registry=https://registry.npmjs.org
npm run check
npm test
npm run build
```

The Firefox package is the **contents** of `dist/firefox-mv3`. Chrome and Edge use the contents of `dist/chrome-mv3`. The manifest belongs at the ZIP root. No signing keys or private services are needed. Do not include node_modules in either upload.

The build script bundles TypeScript with esbuild into readable JavaScript without minification. It includes selected Lucide icons, copies the icon PNGs, CSS, popup HTML and license files, and writes browser-specific MV3 manifests. The extension ships its scripts locally. The background worker handles the opt-in repository queries. See [privacy policy](PRIVACY.md).

For a separate Firefox validation step run `npx --yes web-ext@9.4.0 lint --source-dir dist/firefox-mv3`. To test manually in Firefox 142+, temporarily load the manifest via about:debugging. Open the toolbar popup and enter Qwen/Qwen3-8B. HF and HF-Mirror snippets work offline. Choose ModelScope, accept its optional permissions, check the publisher and disable lookups to clear consent and matches. The in-page entry opens a separate permission page for the Firefox prompt. No login or weight download is needed.

## 中文

将源码解压到空目录，在包含 package-lock.json 的目录执行上面的四条命令。使用 Node.js 24 和 npm 11，保留开发依赖和平台可选依赖。提交商店时，打包对应输出目录中的文件，确保 manifest.json 位于 ZIP 根目录。Firefox 审核源码另附，包含构建脚本和锁文件。安装及操作方法见 [README](README.md)。
