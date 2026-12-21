import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import handler from "../../api/mcp.js";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
process.chdir(fileURLToPath(new URL("../../", import.meta.url)));
const server = new McpServer({
  name: "biton",
  version: readFileSync("VERSION", "utf8").trim(),
});
const slug = z.string().regex(/^[a-z0-9-]+$/);
const paging = {
  offset: z.number().int().nonnegative().optional(),
  limit: z.number().int().positive().optional(),
};
const tools = {
  list_pages: ["Browse compact references", paging],
  search_designs: [
    "Rank references matching a description",
    { ...paging, q: z.string() },
  ],
  get_summary: ["List metadata and source paths", { slug }],
  get_file: [
    "Read one source path from get_summary",
    { slug, file: z.string() },
  ],
  get_tokens: ["Export palette and declared CSS variables", { slug }],
  list_components: ["List semantic blocks", { slug }],
  get_component: [
    "Read a block and page dependencies",
    { slug, id: z.string() },
  ],
  get_screenshot: ["Get preview image URL", { slug }],
  get_design: ["Fetch full source bundle", { slug }],
  get_stats: ["Count catalog entries", {}],
};
for (const [tool, [description, inputSchema]] of Object.entries(tools)) {
  server.registerTool(
    tool,
    { description, inputSchema, annotations: { readOnlyHint: true } },
    (args) => {
      let result;
      handler(
        { query: { ...args, tool } },
        {
          setHeader() {},
          status(code) {
            return {
              send(text) {
                result = {
                  isError: code >= 400,
                  content: [{ type: "text", text }],
                };
              },
            };
          },
        },
      );
      return result;
    },
  );
}
await server.connect(new StdioServerTransport());
