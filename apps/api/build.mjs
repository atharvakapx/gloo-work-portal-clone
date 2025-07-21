import * as esbuild from "esbuild";
import { nodeExternalsPlugin } from "esbuild-node-externals";
import { readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync("./package.json", "utf-8"));
const isProduction = process.env.NODE_ENV === "production";

const options = {
    entryPoints: ["src/index.ts"],
    bundle: true,
    platform: "node",
    target: "node20",
    outfile: "dist/index.js",
    format: "esm",
    sourcemap: !isProduction,
    minify: isProduction,
    banner: {
        js: 'import { createRequire } from "module"; const require = createRequire(import.meta.url);',
    },
    define: {
        "process.env.NODE_ENV": isProduction ? '"production"' : '"development"',
    },
    plugins: [
        nodeExternalsPlugin({
            allowWorkspaces: true,
        }),
    ],
};

async function build() {
    try {
        const context = await esbuild.context(options);
        console.log("✅ Build successful");
        if (process.argv.includes("--watch")) {
            await context.watch();
            console.log("👀 Watching for changes...");
        } else {
            await context.rebuild();
            await context.dispose();
        }
    } catch (error) {
        console.error("❌ Build failed:", error);
        process.exit(1);
    }
}

build();
