/**
 * poteto-mode: contributes three system prompt sections inside the `poteto`
 * preset scope, in this order:
 *
 * 1. `poteto:harness`  the Cursor→DSH mapping (harness/dsh.md), so the model
 *                      can read the Cursor names the skills use;
 * 2. `poteto:catalog`  every bundled skill with its purpose, generated from the
 *                      skills' frontmatter, so a plain-language request routes to
 *                      a skill the operator never names;
 * 3. `poteto:mode`     poteto's `poteto-mode` rules (skills/poteto-mode/SKILL.md).
 *
 * Every text is read from the bundled files when the plugin applies, so the
 * vendored skills stay the single source of truth and nothing is copied into
 * code. Upstream can be re-vendored without touching this file.
 *
 * Sections land right after `deployment:persona-prefix`; the standard persona
 * line stays. `harness:identity` is left alone (unlike the Claude Code preset)
 * because poteto-mode is a working discipline, not an identity.
 * @module dsh-poteto-preset
 */

import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Cordis plugin name. */
export const name = 'poteto-mode';

/** The prompt registry this row contributes to. */
export const inject = ['systemPrompt'];

const MODE_SKILL = new URL('./skills/poteto-mode/SKILL.md', import.meta.url);
const SKILLS_DIR_URL = new URL('./skills/', import.meta.url);
const HARNESS_NOTES = new URL('./harness/dsh.md', import.meta.url);

// Forward slashes so the paths read cleanly inside prompts and briefs.
const PLUGIN_DIR = fileURLToPath(new URL('.', import.meta.url)).replace(/\\/g, '/');
const SKILLS_DIR = fileURLToPath(SKILLS_DIR_URL).replace(/\\/g, '/');
const AGENTS_DIR = fileURLToPath(new URL('./agents/', import.meta.url)).replace(/\\/g, '/');

/**
 * Skills that build on Cursor-only features. The catalog marks them so the
 * model skips them instead of trying and failing; see harness/dsh.md.
 */
const CURSOR_ONLY = new Set(['automate-me', 'make-bot-ui', 'setup-pstack']);

/** Longest description kept per catalog line. */
const CATALOG_DESC_MAX = 140;

const FALLBACK_HARNESS = [
  '# pstack in DeepSeek Harness',
  '',
  'The harness mapping file (harness/dsh.md) is missing from the dsh-poteto-preset package.',
  'Skills live under `' + SKILLS_DIR + '<name>/SKILL.md`; read them directly.',
].join('\n');

const FALLBACK_CATALOG = [
  '# Bundled skill catalog',
  '',
  'The catalog could not be generated. List `' + SKILLS_DIR + '` to see the bundled skills; each is `<name>/SKILL.md`.',
].join('\n');

const FALLBACK_MODE = [
  '# Poteto mode',
  '',
  'The poteto-mode rules (skills/poteto-mode/SKILL.md) are missing from the dsh-poteto-preset package.',
  'Tell the user once, then work with ordinary care.',
].join('\n');

/** Read a UTF-8 file, or undefined (after a warning) when it cannot be read. */
function readText(url, label) {
  try {
    return readFileSync(url, 'utf8');
  } catch (error) {
    console.warn(`[dsh-poteto-preset] failed to read ${label}: ${error?.message ?? String(error)}`);
    return undefined;
  }
}

/** Drop the leading YAML frontmatter block of a SKILL.md. */
function stripFrontmatter(text) {
  return text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
}

/**
 * Parse the simple frontmatter the skills use: `key: value` lines, plus
 * `>` / `|` block scalars for long descriptions.
 */
function parseFrontmatter(text) {
  const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  const result = {};
  if (!block) return result;
  const lines = block[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const match = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(lines[i]);
    if (!match) continue;
    const [, key, raw] = match;
    if (/^[>|][+-]?$/.test(raw)) {
      const folded = raw.startsWith('>');
      const parts = [];
      while (i + 1 < lines.length && (/^\s/.test(lines[i + 1]) || lines[i + 1] === '')) {
        parts.push(lines[++i].trim());
      }
      result[key] = (folded ? parts.filter(Boolean).join(' ') : parts.join('\n')).trim();
    } else {
      result[key] = raw.trim().replace(/^["']|["']$/g, '');
    }
  }
  return result;
}

/**
 * One line per bundled skill, from each SKILL.md's own description. The
 * `principle-*` skills are left out: the poteto-mode rules index them with
 * when-to-apply notes, which is the better routing text.
 */
function buildCatalog() {
  let dirs;
  try {
    dirs = readdirSync(SKILLS_DIR_URL, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith('principle-'))
      .map((entry) => entry.name)
      .sort();
  } catch (error) {
    console.warn(`[dsh-poteto-preset] failed to list the bundled skills: ${error?.message ?? String(error)}`);
    return undefined;
  }
  const lines = [
    '# Bundled skill catalog',
    '',
    'Each skill lives at `{{skills_dir}}<name>/SKILL.md`. The 24 `principle-*` skills are indexed in the Poteto mode rules that follow, not listed here.',
    '',
  ];
  for (const name of dirs) {
    const text = readText(new URL(`./${name}/SKILL.md`, SKILLS_DIR_URL), `skills/${name}/SKILL.md`);
    if (text === undefined) continue;
    const description = (parseFrontmatter(text).description ?? '').replace(/\\"/g, '"').replace(/\s+/g, ' ').trim();
    const clipped = description.length > CATALOG_DESC_MAX ? `${description.slice(0, CATALOG_DESC_MAX).trimEnd()}…` : description;
    const note = CURSOR_ONLY.has(name) ? ' (Cursor-only, skipped in DSH)' : '';
    lines.push(`- \`${name}\`: ${clipped || '(no description)'}${note}`);
  }
  return lines.join('\n');
}

/** Fill the `{{placeholder}}` paths the texts carry. */
function fillPaths(text) {
  return text
    .replaceAll('{{plugin_dir}}', PLUGIN_DIR)
    .replaceAll('{{skills_dir}}', SKILLS_DIR)
    .replaceAll('{{agents_dir}}', AGENTS_DIR);
}

/**
 * Register the harness mapping, the skill catalog and the poteto-mode rules.
 * @param ctx - the preset-scope context of the selected preset revision.
 */
export function apply(ctx) {
  const base = ctx.systemPrompt.getSectionOrder('DEPLOYMENT_PERSONA_PREFIX');
  const modeText = readText(MODE_SKILL, 'skills/poteto-mode/SKILL.md');
  const harnessText = readText(HARNESS_NOTES, 'harness/dsh.md');
  const catalogText = buildCatalog();

  // The mapping comes first: it tells the model how to read the Cursor names
  // the rules and skills use.
  ctx.effect(() => ctx.systemPrompt.section({
    name: 'poteto:harness',
    order: base + 1,
    // Literal prose: paths are filled in above, so no {{variable}} scanning.
    text: fillPaths(harnessText ?? FALLBACK_HARNESS),
    interpolate: false,
  }), 'poteto-mode.harness()');

  ctx.effect(() => ctx.systemPrompt.section({
    name: 'poteto:catalog',
    order: base + 2,
    text: fillPaths(catalogText ?? FALLBACK_CATALOG),
    interpolate: false,
  }), 'poteto-mode.catalog()');

  ctx.effect(() => ctx.systemPrompt.section({
    name: 'poteto:mode',
    order: base + 3,
    text: modeText === undefined ? FALLBACK_MODE : fillPaths(stripFrontmatter(modeText)).trim(),
    interpolate: false,
  }), 'poteto-mode.rules()');
}
