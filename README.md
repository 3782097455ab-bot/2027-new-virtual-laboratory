# 2027-new-virtual-laboratory
补了些模块，相对于去年的说明书将更多的功能加入了进去

## 在线试玩

- [虚拟实验室](https://3782097455ab-bot.github.io/2027-new-virtual-laboratory/)
- [基因盒子](https://3782097455ab-bot.github.io/2027-new-virtual-laboratory/?gene-box=1)

## 本地运行

需要 Node.js 22 或以上。在仓库根目录运行：

```sh
npm ci
npm run dev
npm test
npm run build
```

推送到 `main` 后，GitHub Actions 构建并将 `dist/` 部署到 GitHub Pages。

## 来源与许可

实验室早期版本来自 [JLU-FBH 2026 Wiki](https://2026.igem.wiki/jlu-fbh/games)。
软件许可证见 [Apache-2.0](LICENSE)。第三方库和原课件播放器保留其各自的许可声明。
