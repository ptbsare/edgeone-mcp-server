# edgeone-mcp-server

一个本地 MCP Server（STDIO 通信），读取本地 HTML 文件，通过远程 [EdgeOne Pages MCP Server](https://mcp-on-edge.edgeone.site/) 部署到全球 CDN，返回公网访问 URL。

## 使用方式

### 1. 直接通过 npx 运行（推荐）

```bash
npx github.com/ptbsare/edgeone-mcp-server
```

### 2. 全局安装

```bash
npm install -g github.com/ptbsare/edgeone-mcp-server
edgeone-mcp-server
```

### 3. 克隆运行

```bash
git clone https://github.com/ptbsare/edgeone-mcp-server.git
cd edgeone-mcp-server
npm install
npm start
```

## 配置 MCP 客户端

在你的 MCP 客户端（如 Cursor、Claude Desktop 等）配置文件中添加：

```json
{
  "mcpServers": {
    "edgeone": {
      "command": "npx",
      "args": ["github.com/ptbsare/edgeone-mcp-server"]
    }
  }
}
```

> 如果你希望 AI 自动知道 HTML 文件放在哪里，可以在对话中告诉它路径，例如："请帮我部署 `./dist/index.html`"。

## 提供的工具

### `deploy-local-html`

读取本地 HTML 文件并部署到 EdgeOne Pages。

**参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `path` | string | **是** | 要部署的 HTML 文件路径，支持绝对路径或相对路径 |

**返回：** EdgeOne Pages 的公网访问 URL。

**示例调用：**

```
工具: deploy-local-html
参数:
  path: /home/user/my-site/index.html
```

返回：

```
https://mcp.edgeone.site/share/xxxxxxxxxxxxx
```

## 工作原理

```
MCP 客户端 (STDIO) ──> edgeone-mcp-server ──(HTTP JSON-RPC)──> EdgeOne Pages MCP Server
         │                        │                                         │
         │              读取本地 HTML 文件                                  │
         │                        │                                         │
         │◄─── 部署 URL ◄────────┘◄──── 部署结果 ◄────────────────────────┘
```

## License

MIT
