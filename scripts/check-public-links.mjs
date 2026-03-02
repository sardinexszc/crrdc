import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const rootDir = process.cwd();
const publicDir = join(rootDir, "app", "(public)");

const checks = [
  {
    name: "href hash placeholder",
    pattern: /href\s*=\s*["']#["']/g,
  },
  {
    name: "content link placeholder",
    pattern: /(button\d?_link|button_link|learn_more_link|twitter_url|instagram_url|linkedin_url|youtube_url)\s*:\s*["']#["']/g,
  },
];

function collectFiles(dirPath) {
  const entries = readdirSync(dirPath);
  const results = [];

  for (const entry of entries) {
    const fullPath = join(dirPath, entry);
    const stats = statSync(fullPath);

    if (stats.isDirectory()) {
      results.push(...collectFiles(fullPath));
      continue;
    }

    if (fullPath.endsWith(".tsx") || fullPath.endsWith(".ts")) {
      results.push(fullPath);
    }
  }

  return results;
}

function getLine(content, index) {
  return content.slice(0, index).split("\n").length;
}

const files = collectFiles(publicDir);
const issues = [];

for (const filePath of files) {
  const content = readFileSync(filePath, "utf8");

  for (const check of checks) {
    for (const match of content.matchAll(check.pattern)) {
      if (match.index === undefined) continue;

      issues.push({
        file: relative(rootDir, filePath).replace(/\\/g, "/"),
        line: getLine(content, match.index),
        type: check.name,
        value: match[0],
      });
    }
  }
}

if (issues.length === 0) {
  console.log("✓ No public placeholder links found.");
  process.exit(0);
}

console.error("Found public placeholder links:");
for (const issue of issues) {
  console.error(`- ${issue.file}:${issue.line} [${issue.type}] ${issue.value}`);
}

process.exit(1);
