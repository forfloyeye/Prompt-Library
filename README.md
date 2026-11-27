# Prompt Library · 内部创意工作台

个人内部使用的 Windows 桌面客户端：采集或添加电商参考视频，拆解分镜、画面和口播，再生成三套可复制的带货视频提示词。

## 已实现

- 抖音类目采集入口，支持最近 7/30 天和采集数量；
- 手动添加视频链接、本地视频上传；
- 每次选择 1—3 条视频，默认选择前 3 条；
- FFmpeg 本地抽取关键帧和音频；
- 可配置 OpenAI 兼容的多模态接口与口播转写模型；
- 整体创意拆解、逐镜分镜、画面描述、口播/字幕与镜头作用；
- 固定生成「原拍法复刻 / 卖点强化 / 场景种草」三套提示词；
- 整套或单镜头复制、Markdown 导出、本地工作区恢复；
- 明确标注的保温杯示例，无需 API Key 即可体验完整流程；
- Electron Windows 客户端，正式版启动窗口时自动启动本地服务。

## 启动客户端

要求 Windows、Node.js 20+。

```bash
npm install
npm run dev:client
```

开发客户端支持热更新。运行正式构建：

```bash
npm run build
npm run start:client
```

也可以使用网页开发模式：

```bash
npm run dev -- --host 127.0.0.1 --port 7100
```

## 配置真实 AI 分析

打开右上角 **模型设置**，填写：

- API 地址，例如 `https://api.example.com/v1`；
- API Key；
- 支持图片输入的视觉模型名称；
- 可选的转写模型名称，用于提取口播。

设置保存在本机客户端用户数据目录，不会写入 Git。也可以参考 `.env.example` 使用环境变量。

真实分析目前要求所选视频具有本地文件。只有网页链接而没有视频文件时，请下载后通过 **上传本地视频** 添加。应用不会把示例分析冒充真实模型结果。

## 抖音采集接口

抖音自动采集通过可替换的 HTTP 服务接入。在 **模型设置 → 抖音采集服务** 中填写地址。应用发送：

```json
{
  "category": "保温杯",
  "range": "7",
  "limit": 20
}
```

服务应返回 `videos` 数组。字段如下，`fileUrl` 只有采集服务同时提供本地文件访问地址时才需要：

```json
{
  "videos": [
    {
      "id": "douyin-id",
      "title": "视频标题",
      "author": "达人",
      "url": "原视频地址",
      "cover": "封面地址",
      "views": 100000,
      "likes": 8000,
      "sales": 1200,
      "productTitle": "商品标题",
      "publishedAt": "2026-11-27"
    }
  ]
}
```

未配置采集服务时，接口会明确返回提示，链接添加和本地上传仍可使用。

## 测试与验证

```bash
npm test
npm run lint
npm run build
npm run verify:client
```

`verify:client` 会启动真实 Electron 窗口，验证示例采集、分镜、三套提示词、设置弹窗和链接校验，并在 `artifacts/` 保存截图。

## 打包 Windows 客户端

```bash
npm run dist:win
```

默认在 `release/` 生成便携版。构建脚本也支持：

- `ELECTRON_DIST`：使用已解压的 Electron 目录；
- `ELECTRON_OUTPUT`：自定义输出目录；
- `ELECTRON_UNPACKED=1`：只生成解压即用的 `win-unpacked` 目录。

客户端没有配置代码签名证书，Windows 可能显示未知发布者提示。

## 本地数据

- 上传视频、关键帧、模型设置保存在客户端用户数据目录；
- 网页工作区状态保存在 localStorage；
- `data/`、`release*/`、`artifacts/`、`.env` 和密钥均不进入版本库。
