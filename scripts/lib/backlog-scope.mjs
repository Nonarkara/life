// Where does a design-law backlog entry live?
//
// The Non-Slop baseline is a PROJECT-scope queue: it counts findings on every
// file in the repository, including the evidence this project writes about
// itself and the source art the build turns into shipped derivatives. A reader
// who sees "backlog 70" reasonably hears "seventy defects in the product".
// The number is true and that reading is wrong, so this says which of the two
// the reader is looking at.
//
// It decides SHIPPED by asking the built tree, not by trusting a directory
// name: an entry is on a shipped byte only if the same path exists under out/.
// A source file that the build copies is shipped; a source file the build
// turns into something else is not, and no naming convention can tell those
// apart.
//
// A tree that could not be read is not an empty tree. `readShippedPaths`
// answers null when out/ is missing, and `classifyBacklog` then refuses to
// answer at all — "nothing is on a shipped byte" is a claim, and a claim made
// from an unread tree is a hallucination.
import { readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/** Every path under `outDir`, relative and POSIX-separated. Null if it is not a directory. */
export function readShippedPaths(outDir) {
  if (!existsSync(outDir) || !statSync(outDir).isDirectory()) return null;
  const found = new Set();
  const walk = dir => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else found.add(relative(outDir, full).split(sep).join('/'));
    }
  };
  walk(outDir);
  return found;
}

// The role a path plays when it is not shipped. Order matters: the first match
// wins, so a rule is written where the file is most likely to be found.
const ROLES = [
  [/^review\//, 'evidence', 'captures and reports this project wrote about itself'],
  [/^art\//, 'source art', 'artwork the build turns into shipped derivatives'],
  [/^scripts\//, 'dev tools', 'drivers and lab pages that are never served'],
  [/^docs\//, 'documents', 'prose that is not part of the product']
];

/**
 * @param {{file:string}[]} entries   the baseline's entries
 * @param {Set<string>|null} shipped  from readShippedPaths; null means unread
 */
export function classifyBacklog(entries, shipped) {
  if (!shipped) return { known: false };
  const list = Array.isArray(entries) ? entries : [];
  const groups = {};
  const shippedEntries = [];
  for (const entry of list) {
    const file = String(entry?.file ?? '');
    const role = shipped.has(file)
      ? 'shipped'
      : (ROLES.find(([re]) => re.test(file))?.[1] ?? 'other');
    (groups[role] ??= { count: 0, files: [] }).count++;
    groups[role].files.push(file);
    if (role === 'shipped') shippedEntries.push(entry);
  }
  return { known: true, total: list.length, groups, shipped: shippedEntries };
}

/** One line per role, heaviest first, for a document. */
export function describeBacklog(result) {
  if (!result?.known) return ['The built tree could not be read, so this document cannot say where the backlog lives.'];
  if (!result.total) return ['The backlog is empty.'];
  const lines = [];
  const order = ['shipped', 'evidence', 'source art', 'dev tools', 'documents', 'other'];
  for (const role of order) {
    const g = result.groups[role];
    if (!g) continue;
    lines.push(`- **${g.count}** on ${role}`);
  }
  return lines;
}
