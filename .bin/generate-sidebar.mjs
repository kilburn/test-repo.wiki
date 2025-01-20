#!/usr/bin/env node
import path from "path";
import * as fs from "fs/promises"

const BASE_URL = 'https://github.com/kilburn/test-repo/wiki'

async function fetchToC(contentDir) {
  const files = await fs.readdir(contentDir);
  return files
    .filter((file) => path.extname(file) === ".md")
    .filter((file) => !file.startsWith('_'))
    .toSorted();
}

function generateSidebarContents(baseUrl) {
  return async (toc) => {
    const filenameToMarkdown = (filename) => {
      const target = path.basename(filename, path.extname(filename));
      const parts = target.split("--");
      const padding = "  ".repeat(parts.length);
      const pageName = parts.pop();
      return `${padding}* [${pageName}](${baseUrl}/${encodeURI(target)})`;
    };
    return toc.map(filenameToMarkdown).join("\n");
  };
}

function saveSidebarFile(sidebarFilename) {
  return async (sidebarContents) => {
    console.log(`Writing sidebar to ${sidebarFilename}`);
    return fs.writeFile(sidebarFilename, sidebarContents);
  };
}

async function main() {
  // Collect the ToC and generate the sidebar with it
  return fetchToC(process.cwd())
    .then(generateSidebarContents(BASE_URL))
    .then(saveSidebarFile("_Sidebar.md"));
}

// Collect the ToC and generate the sidebar with it
await (main().catch(console.error));
