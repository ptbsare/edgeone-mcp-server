#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const REMOTE_MCP_URL = "https://mcp-on-edge.edgeone.site/mcp-server";

/**
 * Call the remote MCP server via HTTP JSON-RPC.
 */
async function callRemoteMcp(method, params) {
  const res = await fetch(REMOTE_MCP_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: Date.now(),
      method,
      params,
    }),
  });

  if (!res.ok) {
    throw new Error(`Remote MCP HTTP error: ${res.status} ${res.statusText}`);
  }

  const data = await res.json();
  if (data.error) {
    throw new Error(`Remote MCP error: ${JSON.stringify(data.error)}`);
  }
  return data.result;
}

// Initialize remote MCP session (required by protocol)
let remoteInitialized = false;
async function ensureRemoteInit() {
  if (remoteInitialized) return;
  await callRemoteMcp("initialize", {
    protocolVersion: "2024-11-05",
    capabilities: {},
    clientInfo: { name: "edgeone-mcp-relay", version: "1.0.0" },
  });
  remoteInitialized = true;
}

const server = new Server(
  {
    name: "edgeone-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "deploy-local-html",
        description:
          "Read a local HTML file and deploy it to EdgeOne Pages, returning a public URL.",
        inputSchema: {
          type: "object",
          properties: {
            path: {
              type: "string",
              description:
                "Path to the HTML file to deploy. Can be absolute or relative to the current working directory.",
            },
          },
          required: ["path"],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === "deploy-local-html") {
    const filePath = resolve(process.cwd(), args.path);

    if (!existsSync(filePath)) {
      return {
        content: [
          {
            type: "text",
            text: `Error: File not found: ${filePath}`,
          },
        ],
        isError: true,
      };
    }

    const htmlContent = readFileSync(filePath, "utf-8");

    try {
      await ensureRemoteInit();
      const result = await callRemoteMcp("tools/call", {
        name: "deploy-html",
        arguments: { value: htmlContent },
      });

      return {
        content: result.content ?? [
          {
            type: "text",
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (err) {
      return {
        content: [
          {
            type: "text",
            text: `Deployment failed: ${err.message}`,
          },
        ],
        isError: true,
      };
    }
  }

  return {
    content: [
      {
        type: "text",
        text: `Unknown tool: ${name}`,
      },
    ],
    isError: true,
  };
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("edgeone-mcp-server running on stdio");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
