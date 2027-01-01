# 青青草原

[在线漫游](https://bigbigwolf.gnep-aij.chatgpt.site/) · 用 Three.js 搭建羊村和狼堡。项目以 2005—2013 年的《喜羊羊与灰太狼》早期 Flash 风格为准，优先参考首部 530 集。

进入游戏即可操控灰太狼，默认第三人称跟随。角色和走跑动画由 [src/wolf.js](src/wolf.js) 生成，无需导入模型。

![灰太狼在羊村足球场旁面向大肥羊学校](renders/grassland.png)

- **电脑**　C 切换自由和固定视角。自由视角下按 WASD 或点画面隐藏鼠标，移动鼠标可连续环视，按住 Alt 操作菜单，Esc 释放鼠标。固定视角保留光标，用 ← → 转向。右上角可调灵敏度。
- **快捷键**　Shift 奔跑，V 切换人称，R 回正，滚轮调远近，E 互动，F 看向门或下楼方向。拖入本地 GLB 可临时更换角色。
- **手机**　点右上角「[横屏全屏](renders/mobile.png)」。浏览器限制全屏时会在页面内横屏，竖屏也能直接玩。左下轻推慢走、推到底跑，右手滑动环视，右下角回正或互动。菜单可调灵敏度。
- **[狼堡](renders/castle-hall.png)**　一层大厅两侧通往厨房和实验室。沿任一楼梯上二层，穿过回廊进入卧室。建筑间距、楼层连接、出口与门牌按游戏导航需要设计，原画未确认完整平面布局。

使用 Node.js 22.12+。运行 `npm ci`、`npm run dev` 启动，`node --test` 测试，`npm run build` 构建。

## 原作者与署名

- 三维项目原作者　[W1nterdawn](https://github.com/W1nterdawn/BigBigWolf)
- [动画原作《喜羊羊与灰太狼》](https://www.22dm.com/drama/dr_1.html)　黄伟明导演，原创动力创作组编剧，广东原创动力文化传播有限公司出品。

本项目为非官方同人作品。**获准使用时必须保留完整署名和项目地址。** 署名不等于授权，详见[署名与权利声明](LICENSE)及[第三方许可](public/THIRD_PARTY_NOTICES.txt)。
