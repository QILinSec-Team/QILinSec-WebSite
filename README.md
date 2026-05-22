# 麒麟安全团队 QiLinSec 官网

麒麟安全团队 QiLinSec 官网，定位为“红蓝赛博安全实验室”风格的团队门户，面向招新、技术展示、公告发布、成员展示和社群入口。

## 当前特性

- Astro 静态站点，适合部署到任意静态托管平台。
- Tailwind CSS 构建红蓝暗色赛博终端视觉系统。
- 本地内容后台，可在线写公告和博客并保存为 Markdown。
- Markdown Content Collections 管理公告与技术文章。
- 成员页已接入成员别名、方向、介绍、头像和特殊徽章。
- 联系方式已接入 B站、QQ群、微信群二维码。
- 内置 HarmonyOS Sans SC 字体文件，访问者无需本机安装字体。

## 技术栈

- `Astro`：官网页面、静态路由、内容集合。
- `Tailwind CSS`：视觉系统、响应式布局、组件样式。
- `Markdown`：公告和博客正文。
- `Node.js`：本地内容后台服务。
- `HarmonyOS Sans SC`：项目内置中文字体。

## 常用命令

```bash
npm install
npm run dev
npm run admin
npm run build
npm run preview
```

## 本地访问地址

```text
官网：http://127.0.0.1:4321
本地后台：http://127.0.0.1:8787
```

常用页面：

```text
首页：http://127.0.0.1:4321/
公告：http://127.0.0.1:4321/announcements
博客：http://127.0.0.1:4321/blog
成员：http://127.0.0.1:4321/members
招新：http://127.0.0.1:4321/join
```

## 目录说明

```text
src/components/               组件
src/content/announcements/    公告 Markdown
src/content/posts/            博客 Markdown
src/data/                     站点数据、成员、联系方式、研究方向
src/layouts/                  页面布局
src/pages/                    页面路由
src/styles/global.css         全局样式与字体声明
scripts/admin-server.mjs      本地内容后台
public/fonts/                 HarmonyOS Sans SC 字体文件
public/contact-qq.png         QQ群二维码
public/contact-wechat.png     微信群二维码
public/hkl-founder-logo.jpg   hkl 专用头像 Logo
```

## 内容维护

### 公告

公告文件放在：

```text
src/content/announcements/
```

公告 frontmatter 示例：

```md
---
title: "公告标题"
description: "公告摘要"
date: 2026-05-20
category: "通知"
pinned: false
tags: ["标签"]
---

公告正文。
```

公告分类必须是以下之一：

```text
招新 / 比赛 / 活动 / 站点 / 通知
```

### 博客

博客文件放在：

```text
src/content/posts/
```

博客 frontmatter 示例：

```md
---
title: "文章标题"
description: "文章摘要"
date: 2026-05-20
category: "技术文章"
tags: ["Web安全", "CTF"]
---

文章正文。
```

## 本地内容后台

本地后台是 C 方案：本机运行、直接写入 Markdown 文件、不需要数据库。

启动官网：

```bash
npm run dev
```

另开终端启动后台：

```bash
npm run admin
```

打开：

```text
http://127.0.0.1:8787
```

后台支持：

- 在线写公告，保存到 `src/content/announcements/`
- 在线写博客，保存到 `src/content/posts/`
- 设置标题、摘要、日期、分类、标签、公告置顶
- 自动生成 Markdown frontmatter
- 简单正文预览

注意：

- 该后台只建议本机使用。
- 不要直接暴露到公网。
- 保存后刷新官网页面即可查看内容。

## 成员维护

成员数据位于：

```text
src/data/members.ts
```

成员字段：

```ts
{
  name: "成员别名",
  role: "方向 / 职责",
  bio: "官网一句话介绍",
  avatar: "头像地址",
  badge: "可选特殊徽章",
  tags: ["标签"]
}
```

当前头像规则：

- 普通成员使用 QQ 头像：`https://q1.qlogo.cn/g?b=qq&nk=QQ号&s=640`
- hkl 使用团队 Logo：`public/hkl-founder-logo.jpg`
- hkl 拥有特殊徽章：`创始人 / 总负责人`

隐私建议：

- 建议展示别名、方向、简介和公开成果。
- 不建议展示手机号、学校、真实姓名等敏感信息。

## 联系方式维护

联系方式配置位于：

```text
src/data/contact.ts
```

当前配置：

```text
B站：https://space.bilibili.com/3546751820630410
QQ群：925887693
QQ群二维码：public/contact-qq.png
微信群二维码：public/contact-wechat.png
```

如果微信群二维码过期，替换：

```text
public/contact-wechat.png
```

如果 QQ 群二维码更新，替换：

```text
public/contact-qq.png
```

## 字体维护

项目已内置 HarmonyOS Sans SC 字体。

字体目录：

```text
public/fonts/
```

当前字体文件：

```text
HarmonyOS_Sans_SC_Regular.ttf
HarmonyOS_Sans_SC_Medium.ttf
HarmonyOS_Sans_SC_Bold.ttf
HarmonyOS_Sans_SC_Black.ttf
```

`@font-face` 声明位于：

```text
src/styles/global.css
```

覆盖字重：

```text
400：Regular
500-600：Medium
700：Bold
800-900：Black
```

## 品牌信息

- 中文名称：麒麟安全团队
- 英文名称：QiLinSec
- 设计方向：红蓝赛博终端风 / Red-Blue Cyber Terminal
- 主视觉：`public/logo-dark.png`
- 浅底版本：`public/logo-light.jpg`
- hkl 专用头像：`public/hkl-founder-logo.jpg`

## 构建生产版本

```bash
npm run build
```

构建输出目录：

```text
dist/
```

## 本地预览生产版本

```bash
npm run preview
```

## 上线前 TODO

- 将 `astro.config.mjs` 中的 `site` 替换为真实域名。
- 添加 favicon。
- 添加 Open Graph 专用分享图。
- 根据正式域名生成 sitemap。
- 检查微信群二维码是否过期。
- 确认成员信息均已获得公开展示许可。
