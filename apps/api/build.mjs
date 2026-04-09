import * as esbuild from "esbuild";
import { nodeExternalsPlugin } from "esbuild-node-externals";
import { readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync("./package.json", "utf-8"));
const isProduction = process.env.NODE_ENV === "production";

const commonOptions = {
    bundle: true,
    platform: "node",
    target: "node24",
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

const cronWorkerOptions = {
    ...commonOptions,
    entryPoints: ["src/workers/cron-worker.ts"],
    outfile: "dist/workers/cron-worker.js",
};

async function build() {
    try {
        console.log("Building API...");
        const apiContext = await esbuild.context(apiOptions);

        console.log("Building Queue Worker...");
        const workerContext = await esbuild.context(workerOptions);

        console.log("Building Cron Worker...");
        const cronWorkerContext = await esbuild.context(cronWorkerOptions);

        if (process.argv.includes("--watch")) {
            await apiContext.watch();
            await workerContext.watch();
            await cronWorkerContext.watch();
            console.log("Watching for changes...");
        } else {
            await apiContext.rebuild();
            await workerContext.rebuild();
            await cronWorkerContext.rebuild();
            await apiContext.dispose();
            await workerContext.dispose();
            await cronWorkerContext.dispose();
        }

        console.log("Build successful - API and Workers built");
    } catch (error) {
        console.error("Build failed:", error);
        process.exit(1);
    }
}

build();
