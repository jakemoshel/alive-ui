import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@alive-ui/spec": path.resolve(__dirname, "packages/spec/src/index.ts"),
      "@alive-ui/renderer-web": path.resolve(__dirname, "packages/renderer-web/src/index.ts"),
      "@alive-ui/mcp-server": path.resolve(__dirname, "packages/mcp-server/src/index.ts"),
      "@alive-ui/plugin-opencode": path.resolve(__dirname, "packages/plugin-opencode/src/index.ts"),
      "@alive-ui/plugin-pi": path.resolve(__dirname, "packages/plugin-pi/src/index.ts"),
    },
  },
  test: {
    include: ["packages/**/src/**/*.test.ts", "packages/**/test/**/*.test.ts"],
    environment: "node",
  },
});
