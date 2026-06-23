"use strict";

const fs = require("fs");
const path = require("path");

const PROJECT_KNOWLEDGE_DIR = path.join(process.cwd(), "knowledge");
const MODULE_KNOWLEDGE_DIR = path.join(__dirname, "..", "..", "knowledge");
const KNOWLEDGE_DIR = fs.existsSync(PROJECT_KNOWLEDGE_DIR)
  ? PROJECT_KNOWLEDGE_DIR
  : MODULE_KNOWLEDGE_DIR;

let cachedChunks = null;

function chunkMarkdown(fileName, markdown) {
  const sections = String(markdown || "")
    .split(/\n(?=# )|\n(?=## )/g)
    .map((section) => section.trim())
    .filter(Boolean);

  return sections.flatMap((section, sectionIndex) => {
    const lines = section.split(/\r?\n/);
    const headingLine = lines.find((line) => /^#{1,2}\s+/.test(line)) || "";
    const heading = headingLine.replace(/^#+\s*/, "").trim() || fileName.replace(/\.md$/i, "");
    const body = lines
      .filter((line) => !/^#{1,2}\s+/.test(line))
      .join("\n")
      .trim();
    const paragraphs = body
      .split(/\n\s*\n/g)
      .map((paragraph) => paragraph.replace(/\n+/g, " ").trim())
      .filter(Boolean);
    const chunks = paragraphs.length ? paragraphs : [heading];

    return chunks.map((content, chunkIndex) => ({
      id: `${fileName.replace(/\.md$/i, "")}-${sectionIndex + 1}-${chunkIndex + 1}`,
      fileName,
      topic: fileName.replace(/\.md$/i, ""),
      heading,
      content,
      keywords: `${heading} ${content}`.toLowerCase()
    }));
  });
}

function loadKnowledgeFiles() {
  return fs
    .readdirSync(KNOWLEDGE_DIR)
    .filter((file) => file.endsWith(".md"))
    .sort()
    .map((fileName) => {
      const fullPath = path.join(KNOWLEDGE_DIR, fileName);
      return {
        fileName,
        fullPath,
        content: fs.readFileSync(fullPath, "utf8")
      };
    });
}

function loadKnowledgeChunks() {
  if (cachedChunks) return cachedChunks;

  cachedChunks = loadKnowledgeFiles().flatMap(({ fileName, content }) => chunkMarkdown(fileName, content));

  return cachedChunks;
}

function resetKnowledgeCache() {
  cachedChunks = null;
}

module.exports = {
  loadKnowledgeFiles,
  loadKnowledgeChunks,
  resetKnowledgeCache,
  KNOWLEDGE_DIR
};
