import * as esbuild from "esbuild";
import { copyFileSync, mkdirSync } from "fs";

const isWatch = process.argv.includes("--watch");

mkdirSync("dist", { recursive: true });
copyFileSync("public/index.html", "dist/index.html");

if (isWatch) {
  // 開発サーバ内蔵モード
  const ctx = await esbuild.context({
    entryPoints: ["src/main.ts"],
    bundle: true,
    outfile: "dist/bundle.js",
    sourcemap: true,
    target: "es2020",
    logLevel: "info",
  });

  await ctx.watch();

  await ctx.serve({
    servedir: "dist",
    port: 3000,
  });

  console.log("Dev server: http://localhost:3000");
} else {
  // 本番ビルド
  await esbuild.build({
    entryPoints: ["src/main.ts"],
    bundle: true,
    outfile: "dist/bundle.js",
    sourcemap: true,
    target: "es2020",
    logLevel: "info",
  });
}