"use strict";

const { loadKnowledgeChunks } = require("./knowledge-loader");

function addTerm(terms, value) {
  const normalized = String(value || "").trim().toLowerCase();
  if (!normalized) return;
  terms.add(normalized);
}

function buildTerms({ signals, label, score, conversationStage }) {
  const terms = new Set();
  const list = Array.isArray(signals) ? signals : [];

  list.forEach((signal) => {
    const type = String(signal.type || "").toLowerCase();
    const evidence = String(signal.evidence || "").toLowerCase();
    const interpretation = String(signal.interpretation || "").toLowerCase();
    if (!type && !evidence && !interpretation) return;
    addTerm(terms, type.replaceAll("_", " "));
    addTerm(terms, evidence);
    addTerm(terms, interpretation);
    if (type.includes("ghost")) terms.add("ghosting");
    if (type.includes("dry")) terms.add("dry texting");
    if (type.includes("future")) terms.add("future intent");
    if (type.includes("attachment")) terms.add("attachment styles");
    if (type.includes("reply_effort") || type.includes("response_effort")) terms.add("response effort");
    if (type.includes("red_flag") || type.includes("respect")) terms.add("red flags");
    if (type.includes("avoid")) terms.add("red flags");
    if (type.includes("teasing") || type.includes("mixed")) terms.add("mixed signals");
    if (type.includes("reply") || type.includes("effort")) terms.add("response effort");
    if (type.includes("attachment") || interpretation.includes("avoidant") || interpretation.includes("secure") || interpretation.includes("anxious")) {
      terms.add("attachment");
      terms.add("attachment styles");
    }
    if (evidence.includes("ghost") || interpretation.includes("ghost")) terms.add("ghosting");
    if (evidence.includes("dry") || interpretation.includes("dry")) terms.add("dry texting");
  });

  const safeLabel = String(label || "").toLowerCase();
  if (safeLabel.includes("curious") || safeLabel.includes("interested")) terms.add("mixed signals");
  if (safeLabel.includes("not interested")) terms.add("dry texting");
  if (safeLabel.includes("they like you")) terms.add("future intent");

  const numericScore = Number(score || 0);
  if (numericScore <= 40) {
    terms.add("dry texting");
    terms.add("ghosting");
  }
  if (numericScore >= 60) {
    terms.add("future intent");
    terms.add("reply strategy");
  }

  const stage = String(conversationStage || "").toLowerCase();
  if (stage.includes("ex")) terms.add("red flags");
  if (stage.includes("situationship")) terms.add("mixed signals");

  return [...terms];
}

function scoreChunk(chunk, terms) {
  const haystack = chunk.keywords;
  return terms.reduce((total, term) => {
    if (!term) return total;
    if (haystack.includes(term)) return total + 3;
    const pieces = term.split(/\s+/).filter(Boolean);
    return total + pieces.reduce((pieceTotal, piece) => pieceTotal + (haystack.includes(piece) ? 1 : 0), 0);
  }, 0);
}

function retrieveGuidance({ signals, label, score, conversationStage }) {
  const chunks = loadKnowledgeChunks();
  const terms = buildTerms({ signals, label, score, conversationStage });

  const ranked = chunks
    .map((chunk) => ({
      ...chunk,
      score: scoreChunk(chunk, terms)
    }))
    .filter((chunk) => chunk.score > 0)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
    .slice(0, 3)
    .map(({ id, topic, heading, content, score: relevance }) => ({
      id,
      topic,
      heading,
      content,
      relevance
    }));

  return ranked;
}

module.exports = {
  buildTerms,
  retrieveGuidance
};
