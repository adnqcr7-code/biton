import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const client = new Client({ name: "check", version: "1" });
await client.connect(
  new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL("./server.mjs", import.meta.url))],
  }),
);
try {
  assert.equal((await client.listTools()).tools.length, 10);
  const result = await client.callTool({
    name: "get_file",
    arguments: { slug: "folia", file: "index.html" },
  });
  assert.match(JSON.parse(result.content[0].text).code, /Folia/i);
  console.log("stdio initialization, tools/list and tools/call passed");
} finally {
  await client.close();
}
