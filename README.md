# ACRG · 云边端多智能体协作前端

在左侧提交任务，右侧查看候选 Agent 和匹配度，中间的拓扑图会高亮任务经过的节点。**Mock 模式**可以在本机演示整个流程，无需连接实验室网络或安装后端。

[下载源码 ZIP](https://github.com/zyler-bupt/ioa-frontend/archive/refs/heads/master.zip) · [启动 Mock](#启动-mock) · [接入后端](#接入后端) · [修改前端](#修改前端)

![Mock 演示。左侧显示夜间道路关键帧，中间显示云边端路径，右侧选中 VideoAgent](docs/mock-demo.png)

## 启动 Mock

准备 Python 3.7 或更高版本及现代浏览器。前端使用原生 HTML、CSS 和 JavaScript，主页和注册页的拓扑库随仓库提供，无需运行 `npm install`。

```bash
git clone https://github.com/zyler-bupt/ioa-frontend.git
cd ioa-frontend
python3 -m http.server 8080 --bind 127.0.0.1
```

如果下载了 ZIP，解压后在包含 `index.html` 的目录打开终端，只运行最后一行。Windows 可以用 `py -m http.server 8080 --bind 127.0.0.1`。

**启动后打开 [http://127.0.0.1:8080/?mock=1](http://127.0.0.1:8080/?mock=1)**，选择 **视频关键帧**，再点 **Send**。无需准备视频，左侧会显示示例帧，右侧会选中 `VideoAgent`。按 Ctrl+C 可停止服务。

> 地址中的 `127.0.0.1` 指向打开页面的那台电脑。分享时请发仓库链接或 ZIP，让对方在自己的电脑上启动。直接双击 HTML 可能导致浏览器拦截本地 JSON 请求。

### 试试这些任务

| 操作 | 可以看到的结果 |
| --- | --- |
| 选择「视频关键帧」并发送 | 内置道路示例的第 3 秒静帧、候选 Agent 和拓扑路径 |
| 选择「风险报告」并发送 | 展开执行步骤，查看 `TrafficAgent` 和 `ReportAgent` 如何配合 |
| 选择「天气查询」或输入「查看路况」 | 观察候选列表、选中节点和回答随任务切换 |
| 点击回形针，选择本地视频，输入「提取第 1.5 秒的关键帧」 | 浏览器从所选文件实际截帧，点击图片可放大，按 Esc 关闭 |
| 点击「Register Agent」进行注册，再返回主页 | 当前标签页内的模拟注册信息和拓扑变化 |

**Mock 的数据范围**　路由、评分、报告和天气均来自预设场景。附加视频后只在浏览器内截帧，默认取第 3 秒，超过时长时取接近结尾的帧。文件上限为 200 MiB，编码需受浏览器支持。Mock 不会上传文件、建立后端 WebSocket 连接、调用识别模型或发送告警。模拟注册记录使用 `sessionStorage`，与 Live 的 `localStorage` 分开。

## 接入后端

[默认首页](http://127.0.0.1:8080/) 使用 **Live**。也可点左侧标题旁的 **Live / Mock** 切换。切换会重新加载页面并清空当前对话。

1. 在 [chat.js](js/ioa_user/chat.js) 中将 `BACKEND_HTTP` 设为浏览器可访问的后端地址，包含协议、主机和端口。
2. 检查后端是否允许前端来源。使用 HTTPS 提供页面时，后端需要支持 HTTPS 和 WSS。
3. 发送文本后，在浏览器开发者工具的 Network 面板检查 `/ws`。附加视频时，前端先上传文件，再发送包含文件路径的任务。

| 接口 | 前端约定 |
| --- | --- |
| `POST /upload/video` | 以表单字段 `file` 提交视频。成功时返回 `{"status":"ok","path":"/path/to/file.mp4"}` |
| `WS /ws` | 发送 `run` 请求。响应包含相同的 `request_id`，客户端按 `type` 处理 `data` |
| `GET /files/keyframes/{filename}` | 用于展示后端返回的关键帧路径 |

一个纯文本请求如下。

```json
{
  "type": "run",
  "request_id": "req_001",
  "user_input": "查询北京天气",
  "top_k": 5
}
```

有视频时增加 `uploaded_video_path` 字段。后端可发送 `ack`、`routing`、`thought`、`rewrite`、`status` 或 `log`，用 `final` 或 `error` 结束请求。Mock 复用同一套消息渲染逻辑。

集群监控面板的负载、延迟和任务队列由前端模拟。Live 模式下的报警弹窗是界面提示，实际告警投递情况需向后端核实。

## 修改前端

| 想修改的内容 | 入口 |
| --- | --- |
| 页面布局、样式和模式切换 | [index.html](index.html)、[style.css](css/style.css)、[mode.js](js/ioa_user/mode.js) |
| 示例问题、路由规则、评分和回答 | [mock.js](js/ioa_user/mock.js) 中的 `catalog`、`scenarios` 和 `run` |
| 对话、视频上传和结果渲染 | [chat.js](js/ioa_user/chat.js) |
| 三层拓扑、路径高亮和集群监控 | [core.js](js/ioa_user/core.js)、[topology/](js/ioa_user/topology/)、[clusterMonitor.js](js/ioa_user/clusterMonitor.js) |
| 候选列表和本地 Agent 数据 | [discovery.js](js/ioa_user/discovery.js)、[registry-loader.js](js/ioa_user/registry-loader.js)、[data/registry/](data/registry/) |
| 注册表单及校验 | [register.html](register.html)、[register.js](js/register.js)、[register-style.css](css/register-style.css) |

添加 Mock 场景时，在 `scenarios` 中设置关键词、候选 Agent、状态和回答。设定 `label` 与 `example` 后，欢迎区会生成示例按钮。候选名称要和 `catalog` 及拓扑中的 Agent 名称对应，才能同时更新右侧列表和路径高亮。

修改后可在 Mock 下依次运行视频、报告和天气示例。确认右侧选中项随任务变化，切回 Live 后不再显示模拟回答。若注册表为空，先检查静态服务器根目录下是否存在 `data/registry/`。

### 算力拓扑数据工具

独立的 [算力拓扑页面](compute-topology-render.html) 和 Node.js 脚本用于处理图快照、派生矩阵与 Neo4j 导入数据。运行 Mock 无需先生成矩阵。

[数据模型](docs/compute_topology_data_model.md) · [渲染映射](docs/compute_topology_render_mapping.md) · [Neo4j 导入](docs/compute_topology_neo4j.md)

```bash
# 从图快照生成新矩阵，保留原样例
node scripts/compute_topology/build_matrix_bundle.js \
  data/compute_topology/graph_snapshot.sample.json matrix.local.json

# 校验图和新矩阵
node scripts/compute_topology/validate_topology_data.js \
  data/compute_topology/graph_snapshot.sample.json matrix.local.json

# 导出 Neo4j 导入包
node scripts/compute_topology/export_neo4j_bundle.js \
  data/compute_topology/graph_snapshot.sample.json neo4j.local
```

当前示例图有 12 个节点，仓库原有矩阵的索引有 13 项。重新生成矩阵能对齐维度。校验器还要求至少一个孤立节点，当前示例图不满足这一条件。

### 第三方依赖

主页和注册页使用 [vis-network 10.3.18](https://www.npmjs.com/package/vis-network/v/10.3.18) 的本地 standalone UMD 脚本与样式。上游提供 [MIT](vendor/vis-network/LICENSE-MIT) 和 [Apache 2.0](vendor/vis-network/LICENSE-APACHE-2.0) 双许可。
