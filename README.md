# Microban 移动端适配

这个用户脚本直接在 Microban I–IV 的原网页上运行。推箱子规则、关卡和美术由原网页的 PuzzleScript Plus 引擎加载。仓库只包含移动端界面和控制代码。

## 安装和打开

1. 在支持用户脚本的浏览器里启用脚本管理器。iPhone 或 iPad 的 Safari 可以使用 Userscripts。Android 的 Firefox 可以使用支持移动端的用户脚本扩展。
2. 把 [microban-mobile.user.js](microban-mobile.user.js) 导入脚本管理器。私有仓库需要登录 GitHub 才能下载。使用 Safari Userscripts 时，把文件存入扩展设置里的脚本目录，并允许扩展访问游戏网页。
3. 安装后直接打开游戏页面。从 [Microban I 原版游戏](https://html-classic.itch.zone/html/6643410/Microban-1/index.html) 进入即可在 **Select Level** 中切换全部四部。[原来的 PuzzleScript 播放器入口](https://auroriax.github.io/PuzzleScript/play.html?p=dcbd9ff6eff2d1d352a982cdf0bc0817) 也可以使用。

## 操作和进度

- 单指滑动移动。双指可缩放和平移，点 **缩放回正** 恢复视图。
- 竖屏控制栏在底部，横屏在右侧。**D-pad** 可显示浮动十字键，左下角可拖动，右下角可锁定，上方两角是撤回和重开。
- 每页最多 10 关，显示原版缩略图、编号和通关标记。支持键盘方向键或 WASD，Z/U 撤回，R 重开，Esc 选关。
- 已完成关卡、上次打开的关卡和十字键位置保存在当前浏览器。刷新后会重新打开该关的初始棋局。itch.io 与 PuzzleScript 是两个域名，进度各自保存。

原网页和作品页面由 [au-voleur](https://au-voleur.itch.io/microban-1) 提供。
