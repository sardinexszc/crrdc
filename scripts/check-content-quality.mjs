import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const rootDir = process.cwd();

const requiredHeadFiles = [
  "app/(public)/head.tsx",
  "app/(public)/services/head.tsx",
  "app/(public)/extension-activities/head.tsx",
  "app/(public)/products/head.tsx",
  "app/(public)/privacy/head.tsx",
  "app/(public)/terms/head.tsx",
  "app/(public)/sitemap/head.tsx",
];

const issues = [];

for (const file of requiredHeadFiles) {
  const fullPath = join(rootDir, file);
  if (!existsSync(fullPath)) {
    issues.push(`Missing SEO metadata file: ${file}`);
    continue;
  }

  const content = readFileSync(fullPath, "utf8");
  if (!content.includes("<title>")) {
    issues.push(`Missing <title> in: ${file}`);
  }
  if (!/name=["']description["']/.test(content)) {
    issues.push(`Missing meta description in: ${file}`);
  }
}

const legalConstantPath = join(rootDir, "app/(public)/constants/legal.ts");
if (!existsSync(legalConstantPath)) {
  issues.push("Missing legal constant file: app/(public)/constants/legal.ts");
}

const privacyPagePath = join(rootDir, "app/(public)/privacy/page.tsx");
if (existsSync(privacyPagePath)) {
  const privacyContent = readFileSync(privacyPagePath, "utf8");
  if (!privacyContent.includes("LEGAL_LAST_UPDATED")) {
    issues.push("Privacy page does not use shared LEGAL_LAST_UPDATED constant.");
  }
}

const termsPagePath = join(rootDir, "app/(public)/terms/page.tsx");
if (existsSync(termsPagePath)) {
  const termsContent = readFileSync(termsPagePath, "utf8");
  if (!termsContent.includes("LEGAL_LAST_UPDATED")) {
    issues.push("Terms page does not use shared LEGAL_LAST_UPDATED constant.");
  }
}

if (issues.length) {
  console.error("Content quality checks failed:");
  for (const issue of issues) {
    console.error(`- ${issue}`);
  }
  process.exit(1);
}

console.log("✓ Content quality checks passed.");
