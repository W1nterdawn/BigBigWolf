# 青青草原

[在线漫游](https://bigbigwolf.gnep-aij.chatgpt.site/) · 用 Three.js 搭建羊村和狼堡。项目以 2005—2013 年的《喜羊羊与灰太狼》早期 Flash 风格为准，优先参考首部 530 集。

![从足球场走向大肥羊学校](renders/grassland.png)

- 电脑用 WASD 移动，Shift 加速，按住鼠标左键拖动环视。默认跟随视角，滚轮调远近，按 V 切换第一人称。
- 将自带的 GLB 模型拖入场景，或按 P、在手机上长按视角按钮选择模型。文件只在本页使用，刷新后清除。
- 手机用左侧摇杆移动，滑动画面环视，点入口提示进入。
- 靠近门按 E 或点互动提示，也可以直接点室内的出口门。按 F 或点「看向门」找到出口。狼堡厨房和实验室的门通往大厅。
- 小地图可切换地点。建筑间距及未能从原画核实的出口、门牌和通道按游戏导航需要布置。

使用 Node.js 22.12+。运行 `npm ci`、`npm run dev` 启动，`node --test` 测试，`npm run build` 构建。

## 原作者与署名

- 三维项目原作者　[W1nterdawn](https://github.com/W1nterdawn/BigBigWolf)
- [动画原作《喜羊羊与灰太狼》](https://www.22dm.com/drama/dr_1.html)　黄伟明导演，原创动力创作组编剧，广东原创动力文化传播有限公司出品。

本项目为非官方同人作品。**获准使用时必须保留完整署名和项目地址。** 署名不等于授权，详见[署名与权利声明](LICENSE)及[第三方许可](public/THIRD_PARTY_NOTICES.txt)。
