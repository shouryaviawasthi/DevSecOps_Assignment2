import fs from 'fs';
import path from 'path';

export interface PolicyChunk {
  heading: string;
  content: string;
  score: number;
}

function resolvePolicyPath(): string {
  const candidates = [
    path.resolve(process.cwd(), 'policies/return_policy.md'),
    path.resolve(process.cwd(), '../policies/return_policy.md'),
    path.resolve(__dirname, '../../../policies/return_policy.md'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error('Local return_policy.md document not found.');
}

function loadPolicySections(): Array<{ heading: string; content: string }> {
  const raw = fs.readFileSync(resolvePolicyPath(), 'utf-8');
  const sections = raw.split(/^## /m).slice(1);
  return sections.map((sec) => {
    const newlineIdx = sec.indexOf('\n');
    const heading = newlineIdx === -1 ? sec.trim() : sec.slice(0, newlineIdx).trim();
    const content = newlineIdx === -1 ? '' : sec.slice(newlineIdx + 1).trim();
    return { heading, content };
  });
}

export function searchReturnPolicy(categoryOrQuery: string): {
  query: string;
  source: string;
  matches: PolicyChunk[];
} {
  const sections = loadPolicySections();
  const terms = categoryOrQuery
    .toLowerCase()
    .split(/[^a-z0-9_]+/)
    .filter((t) => t.length > 1);

  const scored: PolicyChunk[] = sections.map((sec) => {
    const haystack = `${sec.heading} ${sec.content}`.toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (sec.heading.toLowerCase().includes(term)) score += 3;
      if (haystack.includes(term)) score += 1;
    }
    if (sec.heading.toLowerCase().includes('general')) {
      score += 1; // Always surface general rules as context
    }
    return { ...sec, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const topMatches = scored.filter((m) => m.score > 0).slice(0, 3);

  return {
    query: categoryOrQuery,
    source: 'policies/return_policy.md',
    matches: topMatches.length > 0 ? topMatches : scored.slice(0, 2),
  };
}
