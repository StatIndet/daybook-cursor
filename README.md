# Daybook 网页光标

这个独立示例保留了 [Daybook](https://github.com/StatIndet/daybook) 原来的网页光标。普通区域显示圆点，悬停在按钮或链接上变为菱形，文本区域显示竖线，缩放目标显示四角取景框。粒子时钟用 Canvas 绘制，Liquid Loop 使用预生成的 SVG 路径。

## 体验

克隆仓库后，用浏览器打开 [`index.html`](index.html) 即可体验。仓库已包含生成好的脚本和字体，打开示例无需安装 npm 依赖。

1. 把鼠标移进网格区，观察圆点跟随。点一下空白处唤出时钟，慢移时钟会跟随，快移时粒子会散开。再次点击空白处可以收起时钟。
2. 试按按钮、编辑输入框，再点击 Liquid Loop 图形缩放。观察光标在悬停和按下时的变化。
3. 点击「播放 Liquid Loop」，把光标移回试用区。位置由鼠标决定，动画会在鼠标停住时继续播放。再点一次按钮可以停止。
4. 取消勾选「自制光标」可切回系统光标。自制光标适用于至少 961px 宽、支持悬停和精细指针的视口。系统启用减少动态效果时也会使用原生光标。

## 用在自己的网页里

将 [`cursor.css`](cursor.css)、[`dist/cursor.js`](dist/cursor.js) 和 [`fonts/`](fonts/) 复制到站点，保持目录关系。在 `body` 末尾加入脚本。

```html
<link rel="stylesheet" href="./cursor.css">

<main id="example">
  <p>这里会使用文本光标。</p>
  <button type="button">悬停显示菱形</button>
  <button data-cursor-zoom type="button">悬停显示取景框</button>
  <div data-native-cursor>这里保持原生光标。</div>
</main>

<script src="./dist/cursor.js"></script>
<script>
  const cursor = DaybookCursor.installCursor(document.getElementById('example'));
  cursor.setClockEnabled(true);
</script>
```

把样式链接放在 `head` 中。省略 `installCursor()` 的参数可让光标覆盖整页。标记 `data-cursor-hover` 可以将普通元素指定为悬停目标。用根元素上的 `--cursor-ink`、`--cursor-accent`、`--cursor-muted` 和 `--cursor-clock-font` 自定义颜色和时钟字体。

异步操作期间可以打开 Liquid Loop。例如只为单个较慢的请求显示反馈，并在成功或失败时清理定时器和光标状态。

```js
async function withLoadingCursor(task) {
  const delay = setTimeout(() => cursor.setLoading(true), 400);
  try {
    return await task();
  } finally {
    clearTimeout(delay);
    cursor.setLoading(false);
  }
}
```

用 `cursor.setEnabled(false)` 恢复系统光标，用 `cursor.setEnabled(true)` 重新启用。页面组件卸载时调用 `cursor.destroy()`，即可移除光标和事件监听器。

## 制作和修改

```sh
npm ci
npm run build
```

- [光标控制器](src/custom-cursor.ts) 根据命中元素选择视觉状态。它用 `requestAnimationFrame` 把光标热点放在鼠标坐标，光标层用 `pointer-events: none` 让点击穿透。切换形状的过渡写在 [`cursor.css`](cursor.css) 中。
- [粒子时钟](src/custom-cursor-clock.ts) 把日期字符、刻度和指针绘到 Canvas 上，每个粒子跟随前一个粒子。快移时继承上一帧的速度，随后减速并淡出。
- [Liquid Loop 关键帧](assets/motion/liquid-loop.mjs) 由 [构建脚本](scripts/build-cursor-motion.mjs) 转成 118 个 SVG 路径。浏览器每 30ms 选取一帧，无需实时计算轮廓。播放控制器在 [`src/liquid-cursor.ts`](src/liquid-cursor.ts)。
- [示例脚本](demo.js) 连接开关、加载动画和试用元素。改动源文件后运行构建命令，重新生成 `src/generated/liquid-loop-frames.ts` 和 `dist/` 里的文件。

仓库的 [首个提交](https://github.com/StatIndet/daybook-cursor/commit/58536f7) 保存了从 [Daybook 原版本](https://github.com/StatIndet/daybook/tree/dcb9379c8eb4d82e69c240a399a069c9ccc9256a) 提取的实现、原样式和构建产物。

光标代码沿用 [MIT 许可证](LICENSE)。时钟沿用 Maple Mono CN 的拉丁字符分片，字体遵循 [SIL Open Font License 1.1](fonts/OFL.txt)。
