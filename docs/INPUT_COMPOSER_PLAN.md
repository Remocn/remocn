# 输入界面：逐帧证据与组件建议

## 已核对的原始帧

源文件：`/Users/jade/Desktop/录屏2026-12-04 15.39.35.mov`。
4.0000 ≤ t < 6.0000 秒共有 114 个实际解码帧，首帧时间戳 4.000000，末帧 5.983333。逐帧图保留 1116 × 626 原分辨率。视频为可变帧率；不要把录屏重采样成 120 帧后当作 120 个原始帧。

逐帧查看器：`/Users/jade/Documents/ChatGPT/EMM/video-breakdown/detail-4-6/4-6秒逐帧检查.html`。

## 背景与 UI 元素的完整接力

| 原片时间 | 元素与变化 | 组件归属 |
|---|---|---|
| 4.00–约 135.6f | 蓝底与斜向高光仍然存在，Logo 主要在放大、随后模糊。不能把 Logo 放大等同于背景放大。 | Logo 与 Soft Blue Background 独立 |
| 约 135.9–141f | 蓝底失焦、蓝色变浅、斜向结构消散，进入近白场。 | Soft Blue Background 的完整退场 |
| 约 141.6–144.9f | 近白场停顿。 | 场景交接的间隙 |
| 约 145.5–154.5f | 新的灰蓝／灰紫柔光背景建立，左下带一点暖色。 | 新输入场景的独立背景 |
| 约 155.1–158.1f | 白色细线先出现，逐渐变成扁圆条。 | 输入容器的展开动画 |
| 约 158.4–166.5f | 扁圆条继续向下展开，形成白色输入区、浅色外框与底托。 | ComposerShell 的分层结构 |
| 约 166.5–171.6f | 占位文字显现，右侧灰色发送按钮建立。 | Placeholder 与 SendAction 的分段入场 |
| 约 171.9–183f | 底部标签从左至右错开出现，标签区被纳入底托。 | 可选 SuggestionTags 插槽 |
| 约 183–201f | 正文开始逐字输入，光标前进；按钮从灰色转为可发送的深色。 | Typewriter 与派生的按钮状态 |
| 约 204–270f | 同一输入框被镜头放大；文字继续输入，构图沿文字尾部／发送区域移动。底部标签被画幅裁切，不等于标签被关闭。 | 独立 CameraRig |
| 约 270–279f | 镜头回到能操作发送按钮的构图，正文停止增加。 | CameraRig 的返回段 |
| 约 279–288f | 演示指针靠近并点击发送按钮。 | PointerClick 与发送状态 |
| 约 303–312f | 输入容器与底托、标签、发送按钮整体失焦并退出；正文不再逐字删除。 | ComposerScene 的整体退场 |
| 约 312–318f | 查询文案以独立的小条目留在新布局中，后续出现搜索步骤。 | QueryHandoff；不是原输入框继续缩小 |

4–6 秒时间点来自逐帧检查。6 秒之后为更密集的抽样核对，边界是近似值。位移、缩放、模糊和透明度是可复现这些画面的实现方案，不是原作者源码或原始参数。

## 两张截图的关系

约 6 秒与 8 秒的画面是同一个输入界面的远景与特写。应共用同一套 UI 节点，再由相机调整缩放、平移与关注目标。不要复制两份输入框，也不要把 8 秒时画外的标签误当作已隐藏。

## 推荐分层

```text
ComposerScene：完整入场、输入、发送、退场
├─ StageBackground：独立的灰蓝柔光背景
├─ CameraRig：缩放、平移、跟踪输入尾部或按钮
│  └─ ComposerView：可替换的 HTML / React UI 外观
│     ├─ Surface：输入区、外框、底托
│     ├─ PromptContent：占位文字、正文、光标
│     ├─ SuggestionTags：可选标签
│     ├─ Attachments：可选附件卡片
│     └─ Actions：可选上传、相机、语音、发送操作
├─ PointerClick：独立演示指针
└─ QueryHandoff：发送后查询条目进入下一布局
```

`ComposerView` 定义外观与状态，不把相机动画写在输入框样式中。`ComposerScene` 根据帧驱动状态和完整生命周期。相机、指针、打字和场景转场可以复用到其他 UI。

## 可选元素与替换外观

以下为建议接口，尚未创建或发布新的输入组件：

```tsx
<ComposerScene
  text="Find my next customer"
  placeholder="Describe what you need…"
  showTags={false}
  tags={[]}
  actions={["attach", "camera", "send"]}
  attachments={[{ id: "brief", name: "brief.pdf", kind: "pdf" }]}
  cameraPreset="type-and-submit"
/>
```

- 隐藏标签：`showTags={false}` 或空标签列表，并从布局中移除标签区域；底托高度、圆角和其他元素的位置随内容重新计算。
- 添加文件操作：把上传按钮作为 Actions 的一个项目；把选中的文件作为 Attachments 的数据。演示视频在指定帧显示文件卡片，不依赖渲染时打开系统文件选择器。
- 相机：将 UI 中的目标标成 `input`、`submit`、`attachment:<id>` 等稳定角色。镜头通过目标区域计算关注位置；删除标签或增加附件后，不继续使用旧的硬编码坐标。
- 替换品牌样式：调整设计变量／预设。结构变化更大时，替换 `ComposerView` 或其插槽，继续复用动画与相机。
- 完全不同的 UI：提供 HTML + CSS、React 组件或结构清楚的截图。HTML / React 最利于保留具体尺寸和层级；截图可直接重建，但需对照校准。单独的 HTML 不能自动说明每个元素应何时动画，需要附上阶段或角色标记。
- 展示视频与真实应用交互分开：展示片通过帧序列驱动输入、文件出现和发送状态；真实应用版本再接 `onChange`、`onAttach`、`onSubmit`。不要让导出视频依赖网络返回速度或真人点击。

## 建议的平台分类

- UI / UI Blocks：ComposerView、SuggestionTags、Attachments、ActionButton。
- Product Scenes：ComposerScene，即这段完整操作演示。
- Camera & Physics：通用 CameraRig。
- Transitions：完整场景交接。
- Soft Blue Background 只保留蓝底自身的出现与消失，不合并下一幕的灰蓝背景和输入框。

当前仓库已有 Input、Button、Caret、Simulated Cursor 等基础实现，可作为内部参考；不需要把原站所有基础组件重新公开到个人库。
