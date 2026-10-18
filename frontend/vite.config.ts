/// <reference types="vitest/config" />
import { defineConfig, loadEnv, searchForWorkspaceRoot } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as {
  version: string;
};

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), "");

  // A production bundle that silently calls http://localhost was the #1 deployment bug.
  // Require an explicit API location; "same-origin" means the API is served from this host.
  if (command === "build" && mode === "production" && !env.VITE_API_BASE_URL) {
    throw new Error(
      "VITE_API_BASE_URL is not set. Use the API's URL, or 'same-origin' when it is proxied under this host.",
    );
  }

  return {
    plugins: [react()],
    define: {
      "import.meta.env.VITE_APP_VERSION": JSON.stringify(pkg.version),
    },
    server: {
      // The landing page reads the matcher's weights from the shared contracts folder.
      fs: { allow: [searchForWorkspaceRoot(process.cwd()), "../contracts"] },
      // In development the app calls same-origin /api and /auth; Vite forwards them to the API.
      proxy: {
        "/auth": { target: "http://127.0.0.1:8080", changeOrigin: true },
        "/api": { target: "http://127.0.0.1:8080", changeOrigin: true },
      },
    },
    build: {
      sourcemap: true,
      rollupOptions: {
        output: {
          manualChunks: {
            react: ["react", "react-dom", "react-router-dom"],
            query: ["@tanstack/react-query"],
            forms: ["react-hook-form", "@hookform/resolvers", "zod"],
          },
        },
      },
    },
    test: {
      environment: "jsdom",
      globals: true,
      setupFiles: ["./src/test/polyfills.ts", "./src/test/setup.ts"],
      css: false,
      env: { VITE_API_BASE_URL: "http://api.test" },
      include: ["src/**/*.test.{ts,tsx}"],
      coverage: {
        provider: "v8",
        reporter: ["text-summary", "lcov"],
        include: ["src/**/*.{ts,tsx}"],
        exclude: ["src/api/schema.d.ts", "src/test/**", "src/**/*.test.{ts,tsx}", "src/main.tsx"],
        // Core modules are unit-tested; whole pages are also covered by the Playwright suite.
        thresholds: {
          lines: 40,
          "src/api/**": { lines: 70 },
          "src/context/**": { lines: 90 },
          "src/lib/**": { lines: 60 },
        },
      },
    },
  };
});
