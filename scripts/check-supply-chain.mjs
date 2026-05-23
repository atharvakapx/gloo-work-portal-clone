#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { extname, relative, resolve } from "node:path";

const MAX_LINE_LENGTH = 2000;

const SCAN_EXTENSIONS = new Set([
    ".js",
    ".cjs",
    ".mjs",
    ".jsx",
    ".ts",
    ".tsx",
    ".cts",
    ".mts",
]);

const EXCLUDE_PATH_FRAGMENTS = [
    "node_modules/",
    ".next/",
    ".turbo/",
    "dist/",
    "build/",
    "coverage/",
    "out/",
    ".git/",
];

const CREATE_REQUIRE_ALLOWLIST = new Set(["apps/api/build.mjs"]);

const FILE_ALLOWLIST = new Set(["scripts/check-supply-chain.mjs"]);

const KNOWN_BAD_GITIGNORE_LINES = [
    {
        pattern: "config.bat",
        reason: "Was added by the postcss/Shai-Hulud injector to keep its loader file out of commits — see incident commits 58bb6691 (introduction) and d907e914 (cleanup).",
    },
];

const KNOWN_BAD_FILENAMES = [
    {
        name: "config.bat",
        reason: "Windows loader filename associated with the postcss/Shai-Hulud injector.",
    },
];

const PATTERNS = [
    {
        id: "global-index-loader",
        regex: /global\s*\[\s*['"`]/,
        message:
            "global[...] indexing detected. Common obfuscated-loader pattern (e.g. global['!']=require) used to hide dynamic require() lookups from static scanners.",
    },
    {
        id: "fromcharcode-del",
        regex: /String\.fromCharCode\s*\(\s*127\s*\)/,
        message:
            "String.fromCharCode(127) decoder. DEL-character separator trick used by the obfuscated postcss/Shai-Hulud malware family.",
    },
    {
        id: "createrequire-esm",
        regex: /createRequire\s*\(\s*import\.meta\.url\s*\)/,
        message:
            "createRequire(import.meta.url) outside allowlist. Used as a dropper stub to recover require() in ESM. If legitimate, add the path to CREATE_REQUIRE_ALLOWLIST in scripts/check-supply-chain.mjs with a justifying note.",
        respectsAllowlist: true,
    },
    {
        id: "trailing-payload",
        regex: /export\s+default\s+\w+\s*;[ \t]{20,}\S/,
        message:
            "Code appended after `export default ...;` with a large whitespace gap. Visual-hiding trick used to push payloads off-screen on the same physical line.",
    },
];

function isExcludedPath(relPath) {
    return EXCLUDE_PATH_FRAGMENTS.some((frag) => relPath.includes(frag));
}

function shouldScan(relPath) {
    if (isExcludedPath(relPath)) return false;
    if (FILE_ALLOWLIST.has(relPath)) return false;
    return SCAN_EXTENSIONS.has(extname(relPath));
}

function listTrackedSourceFiles() {
    const out = execFileSync(
        "git",
        ["ls-files", "--cached", "--others", "--exclude-standard"],
        { encoding: "utf8" }
    );
    return out.split("\n").filter(Boolean).filter(shouldScan);
}

function isReadableFile(absPath) {
    try {
        return statSync(absPath).isFile();
    } catch {
        return false;
    }
}

function scanFile(relPath) {
    const absPath = resolve(relPath);
    if (!isReadableFile(absPath)) return [];

    const content = readFileSync(absPath, "utf8");
    const lines = content.split("\n");
    const findings = [];

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const lineNo = i + 1;

        if (line.length > MAX_LINE_LENGTH) {
            findings.push({
                file: relPath,
                line: lineNo,
                id: "long-line",
                message: `Line is ${line.length} chars (limit ${MAX_LINE_LENGTH}). Obfuscated payloads are often appended to a single line with whitespace padding to push them off-screen.`,
            });
        }

        for (const pattern of PATTERNS) {
            if (!pattern.regex.test(line)) continue;
            if (
                pattern.respectsAllowlist &&
                CREATE_REQUIRE_ALLOWLIST.has(relPath)
            ) {
                continue;
            }
            findings.push({
                file: relPath,
                line: lineNo,
                id: pattern.id,
                message: pattern.message,
            });
        }
    }

    return findings;
}

function toRepoRelative(p) {
    return relative(process.cwd(), resolve(p));
}

function listAllTrackedFiles() {
    try {
        const out = execFileSync(
            "git",
            ["ls-files", "--cached", "--others", "--exclude-standard"],
            { encoding: "utf8" }
        );
        return out.split("\n").filter(Boolean);
    } catch {
        return [];
    }
}

function scanGitignoreFiles(allTracked) {
    const findings = [];
    const gitignorePaths = allTracked.filter(
        (p) => p === ".gitignore" || p.endsWith("/.gitignore")
    );
    for (const relPath of gitignorePaths) {
        const absPath = resolve(relPath);
        if (!isReadableFile(absPath)) continue;
        const lines = readFileSync(absPath, "utf8").split("\n");
        for (let i = 0; i < lines.length; i++) {
            const trimmed = lines[i].trim();
            if (!trimmed || trimmed.startsWith("#")) continue;
            for (const bad of KNOWN_BAD_GITIGNORE_LINES) {
                if (trimmed === bad.pattern) {
                    findings.push({
                        file: relPath,
                        line: i + 1,
                        id: "gitignore-breadcrumb",
                        message: `'${bad.pattern}' in .gitignore. ${bad.reason}`,
                    });
                }
            }
        }
    }
    return findings;
}

function scanForKnownBadFilenames(allTracked) {
    const findings = [];
    for (const relPath of allTracked) {
        const basename = relPath.split("/").pop() ?? "";
        for (const bad of KNOWN_BAD_FILENAMES) {
            if (basename === bad.name) {
                findings.push({
                    file: relPath,
                    line: 0,
                    id: "known-bad-filename",
                    message: `Tracked file '${bad.name}'. ${bad.reason}`,
                });
            }
        }
    }
    return findings;
}

function main() {
    const argFiles = process.argv.slice(2);
    const files =
        argFiles.length > 0
            ? argFiles.map(toRepoRelative).filter(shouldScan)
            : listTrackedSourceFiles();

    const findings = files.flatMap(scanFile);

    const allTracked = listAllTrackedFiles();
    findings.push(...scanGitignoreFiles(allTracked));
    findings.push(...scanForKnownBadFilenames(allTracked));

    if (findings.length === 0) {
        console.log(
            `Supply-chain guard: scanned ${files.length} file(s), no findings.`
        );
        return;
    }

    console.error(
        `Supply-chain guard: ${findings.length} finding(s) across ${files.length} file(s)\n`
    );
    for (const f of findings) {
        console.error(`  ${f.file}:${f.line}  [${f.id}]`);
        console.error(`    ${f.message}\n`);
    }
    console.error(
        "Investigate before committing. False positives can be allowlisted in scripts/check-supply-chain.mjs."
    );
    process.exit(1);
}

main();
