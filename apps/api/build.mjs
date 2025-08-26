import * as esbuild from "esbuild";
import { nodeExternalsPlugin } from "esbuild-node-externals";
import { readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync("./package.json", "utf-8"));
const isProduction = process.env.NODE_ENV === "production";

const commonOptions = {
    bundle: true,
    platform: "node",
    target: "node20",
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

const apiOptions = {
    ...commonOptions,
    entryPoints: ["src/index.ts"],
    outfile: "dist/index.js",
};

const workerOptions = {
    ...commonOptions,
    entryPoints: ["src/workers/queue-worker.ts"],
    outfile: "dist/workers/queue-worker.js",
};

async function build() {
    try {
        console.log("🔨 Building API...");
        const apiContext = await esbuild.context(apiOptions);

        console.log("🔨 Building Worker...");
        const workerContext = await esbuild.context(workerOptions);

        if (process.argv.includes("--watch")) {
            await apiContext.watch();
            await workerContext.watch();
            console.log("👀 Watching for changes...");
        } else {
            await apiContext.rebuild();
            await workerContext.rebuild();
            await apiContext.dispose();
            await workerContext.dispose();
        }

        console.log("✅ Build successful - API and Worker built");
    } catch (error) {
        console.error("❌ Build failed:", error);
        process.exit(1);
    }
}

build();
