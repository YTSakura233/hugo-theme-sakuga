# Sakuga 主题

一个带"动画冲击帧"动效的 Hugo 博客主题：粗描边、硬投影、弹簧式的挤压与回弹，点击时画布上会炸开冲击星、烟团和漫画拟声字（ドン！ポン！カチ！シュッ！）。

动效核心来自 [sakuga-vfx](https://github.com/finktheartist/sakuga-vfx)（MIT，原样收录在 `assets/js/vendor/`），主题自己的交互逻辑在 `assets/js/sakuga-blog.js`。

## 安装

在你的 Hugo 站点根目录：

```bash
git submodule add https://github.com/YTSakura233/hugo-theme-sakuga.git themes/sakuga
```

然后在站点配置里写 `theme = "sakuga"`。需要 Hugo 0.146.0 以上（extended 版非必需）。

更新主题：

```bash
git submodule update --remote themes/sakuga
```

## 动效一览

| 位置 | 效果 |
| --- | --- |
| 首页大标题 | 逐字弹入 |
| 头像 | 每次会话首次进入时炸一次 ドン!；点击轮换 ドン/ポン/ゴゴ/ズザ |
| 文章卡片 | 悬停抬起、按下挤压、点击反色闪帧 + 冲击星 + ドン! 后跳转 |
| 导航 / 标签 / 按钮 | 按下挤压，弹出小楔形 |
| 深色模式开关 | 弹簧滑块 + 闪光 + ポン |
| 代码块复制 | カチ! |
| 回到顶部 | 速度线 + シュッ |
| 滚动 | 卡片带轻微倾斜弹入；文章页顶部有阅读进度条，目录高亮跟随 |

系统开启"减少动态效果"时，全部动效自动关闭。

## 配置

沿用 `config/_default/params.toml` 中原有的字段：`sidebar.avatar / emoji / subtitle`、`footer.since / customText`、`colorScheme`、`article.readingTime / license / math`、`comments.giscus.*`。

- 网站图标：`favicon`（推荐 SVG）、`faviconIco`（旧浏览器兜底）、`appleTouchIcon`、`webmanifest`，都写相对于 `static/` 的路径，不写的就不输出。
- 文章封面：front matter 写 `image: cover.jpg`，或直接在文章目录里放一个 `cover.*`。没有封面的文章会自动生成一张漫画速度线风格的封面。
- 分类颜色：在分类的 `_index.md` 里写 `style: { background: "#2a9d8f", color: "#fff" }`。
- 自定义样式：新建站点根目录下的 `assets/css/custom.css`，会自动追加在主题样式之后。
- 改配色：覆盖 `assets/css/main.css` 顶部 `:root` 里的变量即可（`--acc` 粉色强调、`--soft` 投影色、`--pri` 主色）。

## 许可

MIT，见 [LICENSE](LICENSE)。`assets/js/vendor/sakuga-core.js` 来自 sakuga-vfx，同为 MIT。
