# HubFetch

在 Hugging Face 和 HF-Mirror 的模型与数据集页面，选择 Hugging Face、HF-Mirror 或 ModelScope，复制可在目标终端执行的下载命令。可在本机浏览、远程服务器下载。扩展不会执行命令或中转文件。

**0.1.4 · 上架前测试版**　支持桌面 Chrome / Edge 116+ 和 Firefox 142+，尚未在商店发布。

## 本地安装

已经有解压好的浏览器包时，直接加载包含 `manifest.json` 的目录。仅下载 GitHub 源码时，先按下方步骤构建。

| 浏览器 | 安装方法 |
| --- | --- |
| Chrome | 打开 `chrome://extensions/`，开启开发者模式，点击“加载已解压的扩展程序”，选择 `dist/chrome-mv3` 文件夹。 |
| Edge | 打开 `edge://extensions/`，开启开发人员模式，点击“加载解压缩的扩展”，选择同一个 `dist/chrome-mv3` 文件夹。 |
| Firefox | 打开 `about:debugging#/runtime/this-firefox`，点击“临时载入附加组件”，选择 `dist/firefox-mv3/manifest.json`。重启浏览器后需重新载入。 |

安装或重新加载后，刷新已有的 Hugging Face 或 HF-Mirror 页面。Firefox 如果没有出现按钮，请检查扩展对 huggingface.co 和 hf-mirror.com 的站点访问权限。无需给扩展提供账号密码或令牌。

升级后若浏览器提示申请 hf-mirror.com 的站点权限，允许访问后刷新页面。在 [HF-Mirror](https://hf-mirror.com/Qwen/Qwen3-8B) 打开仓库或在工具栏粘贴镜像链接时默认选中 HF-Mirror。官方链接和直接输入的仓库 ID 默认选中 Hugging Face。若网站显示访问验证，可在工具栏粘贴仓库链接生成命令。

## 三分钟试用

1. 打开 [Nemotron 模型](https://huggingface.co/nvidia/Nemotron-Labs-Cascade-3-30B-A3B)，点击仓库标题行的“下载模型”。选择运行命令的终端，默认 Linux / macOS，也支持 PowerShell 和 CMD。
2. 选“单个文件”，输入 `README.md`，先试一个小文件。在“首次使用”直接复制安装命令，建议在服务器的独立 Python 环境中安装。再复制下载命令并在目标终端执行。留空目录使用平台默认缓存。
3. 选择 HF-Mirror，检查镜像地址与临时环境变量。只建议对公开文件使用第三方镜像。切换到 Hugging Face 时，普通 `hf download` 会沿用终端已有的环境，包括先前设置的 `HF_ENDPOINT`。
4. 首次选择 ModelScope 时，按提示允许联网查询。Firefox 网页按钮会打开扩展授权页，请确认后返回原仓库。拒绝后仍可使用本地命令。有多个同名仓库时，展开列表选择所需的发布者，例如 `nv-community`。核对目标仓库、文件差异与授权要求，再复制命令。魔搭使用自己的默认版本，文件路径可能不同。切换渠道或版本时建议使用独立目录，避免混合文件。
5. 打开 [PrevisWorld 数据集](https://huggingface.co/datasets/PrevisWorld/PrevisWorld) 检查数据集参数，或在 [config.json](https://huggingface.co/Qwen/Qwen3-8B/blob/main/config.json) 页面试用单文件模式。
6. 无法打开 Hugging Face 时，点工具栏 HubFetch 图标，选择类型并输入 `组织名/仓库名` 或完整 HF 链接。命令可离线生成。自动查询失败时，可手动指定公开魔搭仓库，或确认名称可公开后主动搜索。

右上角切换中文和英文。目录结尾保留仓库名时，可选择“记住父目录”，模型和数据集分别保存。需要含空格的路径时直接输入原文，插件负责引号处理。请使用具体路径，避免环境变量、波浪号、通配符和上级路径。

## Git 下载

在“完整仓库”下可直接复制 Git 命令。安装 Git 和 Git LFS 后，先执行 `git lfs install`。使用新目录或空目录，在普通克隆和跳过 LFS 文件之间任选一种。跳过时只下载 LFS 指针，日后可在仓库内运行 `git lfs pull`。普通 Git 文件仍会下载。保存目录留空时，Git 默认在当前路径下创建以仓库名命名的目录。

- Hugging Face 和 HF-Mirror 使用当前模型或数据集路径。镜像 Git 地址可能跳转至 huggingface.co，无法直连时建议使用镜像 CLI 或 SDK。
- ModelScope 使用选中的魔搭仓库及其默认分支。分支或标签页面会为 HF 生成 `--branch`，固定提交和特殊引用请用 CLI 或 SDK。单文件模式不提供整仓克隆。
- Git 命令使用终端现有的 Git 配置，插件不会执行命令或读取凭证。

## 匹配边界与隐私

查看[隐私说明](PRIVACY.md)。如需撤回授权，在 ModelScope 页签点击“关闭魔搭联网查询并清除缓存”。Firefox 还可在附加组件管理器中撤回数据权限。

- 页面按钮只出现在支持的 `owner/name` 仓库。原生和镜像命令在本地生成。工具栏允许直接输入 ID。镜像、网络、授权与客户端版本会影响实际可用性。
- 选择 ModelScope 时，扩展优先核对镜像页面标明的仓库 ID、类型和公开状态。在官网、工具栏或缺少页面标记时，使用无 Cookie 的请求向链接来源站点核对公开状态。镜像 API 可能重定向到 huggingface.co，无法访问时可手动确认公开名称并搜索。确认公开后向 modelscope.cn 发送仓库名称，按类型展示最多 50 个搜索结果。无法确认时不自动搜索。手动指定魔搭 ID 仅用该 ID 查询魔搭。检查模型权重时还会向两站请求公开文件元数据。请勿向第三方提交私有名称。
- 只有一个同名结果时预选。名称相同无法证明来源、版本或完整性。模型默认主分支只比较返回的根目录权重元数据和部分同名文件，不覆盖所有分页、子目录、分词器、脚本或额外文件。未检测到差异不代表整个仓库相同。数据集只匹配仓库，未验证数据内容。
- 终端、语言、保存偏好和候选缓存保存在本地。候选缓存最多 40 条，1 小时后重新查询，可点击“重新查询”。无自建后台或遥测。打开目标网站或执行命令时适用目标服务的政策。

## 从源码构建

详见[构建与审核说明](BUILDING.md)。建议使用 Node.js 24 和 npm。在仓库根目录运行

```sh
npm ci
npm run check
npm test
npm run build
```

构建输出为 `dist/chrome-mv3` 和 `dist/firefox-mv3`。修改后重新构建，在浏览器扩展页重新加载，再刷新仓库页。

## English

HubFetch generates CLI, Git and Python snippets for public models and datasets, including mirror commands and on-demand ModelScope matching. Run the commands above to build. Load `dist/chrome-mv3` unpacked in Chrome or Edge, or temporarily load `dist/firefox-mv3/manifest.json` in Firefox. Refresh your HF or HF-Mirror tab or paste an ID into the toolbar popup. Select the language in the header.

[Privacy policy](PRIVACY.md) · [Build instructions](BUILDING.md)

The extension never starts a download. With your permission, ModelScope lookup sends public repository names and requests file metadata. It cannot prove an entire repository is identical. Check the publisher, file paths, terms and revision before downloading.

[问题反馈 / Issues](https://github.com/zhtstar/HubFetch/issues) · [MIT](LICENSE)
