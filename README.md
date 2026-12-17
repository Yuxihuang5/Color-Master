# 色感大王｜二十四节气调色挑战

一个可以直接部署到 GitHub Pages 的静态调色互动网站，支持电脑和手机浏览器。

## 功能
- 二十四节气目标色与随机换色
- 添加颜料、拖动画笔混色及实时相似度
- 调色提示、完成挑战、保存色卡图片
- 本机最高成绩（`localStorage`）
- 颜料选择、持续涂抹及完成提示音效

## 发布到 GitHub Pages
1. 在 GitHub 新建公开仓库（例如 `color-match`）。
2. 把本压缩包**解压后**的所有文件上传到仓库根目录。请确保 `index.html` 在根目录，而不是嵌套文件夹。
3. 打开仓库 **Settings → Pages**，在 **Build and deployment** 下选择 **Deploy from a branch**，分支选 `main`，文件夹选 `/ (root)`，然后点击 **Save**。
4. 待 GitHub Pages 发布完成后，在 Settings → Pages 查看站点链接。常见地址格式：`https://<username>.github.io/<repository>/`。

无需安装依赖或执行构建命令。`index.html` 引用同目录下的 `styles.css`、`app.js` 和 MP3 资源。

## 本地预览
推荐使用静态服务器运行：

```bash
python3 -m http.server 8000
```

随后打开 `http://localhost:8000`。直接双击 `index.html` 也可尝试预览，但浏览器可能限制本地存储或音频。

## 注意
- 成绩仅保存在用户当前浏览器中，不会跨设备同步。
- 首次播放音频需要用户操作触发，部分移动浏览器仍可能限制播放。
- 无需小红书小工具容器或第三方服务。
