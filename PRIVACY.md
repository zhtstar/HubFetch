# HubFetch 隐私说明 / Privacy policy

适用于 HubFetch 0.1.4 · 2026-12-24

HubFetch 在本机生成模型和数据集下载命令。开发者没有运营数据接收服务器，不收集遥测、投放广告或出售用户数据。

## 本机处理

- 插件读取 huggingface.co 和 hf-mirror.com 当前仓库的页面地址及标题区信息，识别模型、数据集、版本、文件路径和公开状态。也可直接在工具栏输入仓库 ID 或链接。
- 语言、终端类型、主动保存的模型或数据集父目录以及联网授权选择保存在浏览器扩展的本地存储中。目录和命令不会作为查询内容发送。点击复制时插件只向剪贴板写入该命令，不读取剪贴板。
- 选用魔搭查询后，本地最多缓存 40 条自动匹配记录，含来源、仓库 ID、时间与候选元数据。超过一小时不复用，下次写缓存时清理过期记录。选择“关闭魔搭联网查询并清除缓存”会清除授权记录及缓存。可分别重置保存目录，卸载扩展可删除本地扩展存储。

## 联网范围

1. 生成 Hugging Face 和 HF-Mirror 命令无需插件发起网络请求。联网匹配默认关闭。首次选择 ModelScope 时可拒绝，Firefox 还需允许相应的可选数据权限。允许后，选择魔搭渠道才会发起查询。关闭查询不撤销已经发出的请求。
2. 扩展先检查对应镜像页面的公开标记，或将完整仓库 ID 和资源类型提交至来源站点 huggingface.co 或 hf-mirror.com 检查可见性。镜像可能重定向到官网。已明确标为私有时不自动搜索。状态不明时，用户可另行确认名称公开再搜索。
3. 自动搜索只向 modelscope.cn 发送仓库短名称和资源类型。手动指定时发送输入中提取的魔搭仓库 ID 和类型。对可比较的模型，选定候选后会分别向来源站点和魔搭提交各自的 ID 查询文件元数据。请勿输入私有信息。请求不附带用户 Cookie、访问令牌或原页面引用地址。站点可看到 IP 地址等网络信息，并可能按自己的政策记录请求。
4. 主动打开外部链接（包括 GitHub 项目、隐私页和魔搭仓库）或自行执行命令时，相关网站与客户端按各自的隐私政策及用户环境设置处理数据。扩展不会代为下载或执行命令。

## English

HubFetch 0.1.4 generates commands locally. The developer operates no collection server, analytics or advertising and does not sell user data. The extension reads the current Hugging Face or HF-Mirror repository URL and header metadata or uses the ID or URL you provide. It writes the selected snippet to the clipboard on request and never reads the clipboard.

Language, shell, saved parent folders, lookup consent and up to 40 automatic matches are stored locally. Matches include the source ID, time and candidate metadata. Entries expire for reuse after one hour and are pruned on subsequent cache writes. Disable lookups in the ModelScope tab to clear consent and matches. Reset saved folders individually or uninstall to remove local extension storage.

Generating HF and mirror commands requires no extension network requests. ModelScope matching is off until you opt in. Firefox also requests optional data permissions. Selecting the ModelScope tab after consent checks mirror page metadata or sends the full ID and type to huggingface.co or hf-mirror.com to check visibility. The mirror may redirect to HF. Private repositories are excluded from automatic searches. If visibility is unknown, you may explicitly confirm a name is public. Searches send the short name and type to modelscope.cn. Manual checks send the specified ModelScope ID and type. Model comparisons request file metadata from each service using its own ID. Do not enter private information.

Requests omit credentials and referrer. They do not send saved folders or generated commands. Services may log IP addresses and requests. Revocation cannot recall requests already sent. External links and commands you run are subject to the respective services and client settings. HubFetch never executes commands.

[联系开发者 / Contact via GitHub Issues](https://github.com/zhtstar/HubFetch/issues) · 请勿公开敏感信息。Please omit sensitive details.
