# 青青草原

[在线漫游](https://bigbigwolf.gnep-aij.chatgpt.site/) · 用 Three.js 搭建羊村和狼堡。项目以 2005—2013 年的《喜羊羊与灰太狼》早期 Flash 风格为准，优先参考首部 530 集。

进入游戏即可操控灰太狼，默认第三人称跟随。角色和走跑动画由 [src/wolf.js](src/wolf.js) 生成，无需导入模型。

![灰太狼在羊村足球场旁面向大肥羊学校](renders/grassland.png)

- **电脑**　按 WASD 或点一下画面锁定鼠标，移动鼠标可连续转圈。按住 Alt 操作菜单，松开恢复环视。Esc 释放鼠标。若浏览器不允许锁定，光标停在左右边缘也能持续转向。
- **移动与互动**　Shift 奔跑，V 切换视角，滚轮调远近，靠近门按 E，按 F 看向门或下楼方向。拖入本地 GLB 可临时更换角色，刷新恢复灰太狼。
- **手机**　推荐[横屏](renders/mobile.png)，竖屏也能玩。左下区域按住移动，推到底奔跑，右侧滑动环视，右下角回正视角或互动。点右上角打开菜单。
- **[狼堡](renders/castle-hall.png)**　一层大厅两侧通往厨房和实验室。沿任一楼梯上二层，穿过回廊进入卧室。建筑间距、楼层连接、出口与门牌按游戏导航需要设计，原画未确认完整平面布局。

使用 Node.js 22.12+。运行 `npm ci`、`npm run dev` 启动，`node --test` 测试，`npm run build` 构建。

## 原作者与署名

- 三维项目原作者　[W1nterdawn](https://github.com/W1nterdawn/BigBigWolf)
- [动画原作《喜羊羊与灰太狼》](https://www.22dm.com/drama/dr_1.html)　黄伟明导演，原创动力创作组编剧，广东原创动力文化传播有限公司出品。

本项目为非官方同人作品。**获准使用时必须保留完整署名和项目地址。** 署名不等于授权，详见[署名与权利声明](LICENSE)及[第三方许可](public/THIRD_PARTY_NOTICES.txt)。
