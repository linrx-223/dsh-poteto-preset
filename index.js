/**
 * poteto-mode: contributes poteto's `poteto-mode` rules and the Cursor→DSH
 * harness mapping as system prompt sections inside the `poteto` preset scope.
 *
 * Both texts are read from the bundled files when the plugin applies, so the
 * vendored skills stay the single source of truth and nothing is copied into
 * code. Upstream can be re-vendored without touching this file.
 *
 * Sections land right after `deployment:persona-prefix`; the standard persona
 * line stays. `harness:identity` is left alone (unlike the Claude Code preset)
 * because poteto-mode is a working discipline, not an identity.
 * @module dsh-poteto-preset
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Cordis plugin name. */
export const name = 'poteto-mode';

/** The prompt registry this row contributes to. */
export const inject = ['systemPrompt'];

const MODE_SKILL = new URL('./skills/poteto-mode/SKILL.md', import.meta.url);
const HARNESS_NOTES = new URL('./harness/dsh.md', import.meta.url);

// Forward slashes so the paths read cleanly inside prompts and briefs.
const PLUGIN_DIR = fileURLToPath(new URL('.', import.meta.url)).replace(/\\/g, '/');
const SKILLS_DIR = fileURLToPath(new URL('./skills/', import.meta.url)).replace(/\\/g, '/');
const AGENTS_DIR = fileURLToPath(new URL('./agents/', import.meta.url)).replace(/\\/g, '/');

const FALLBACK_HARNESS = [
  '# pstack in DeepSeek Harness',
  '',
  'The harness mapping file (harness/dsh.md) is missing from the dsh-poteto-preset package.',
  'Skills live under `' + SKILLS_DIR + '<name>/SKILL.md`; read them directly.',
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

/** Fill the `{{placeholder}}` paths the harness notes carry. */
function fillPaths(text) {
  return text
    .replaceAll('{{plugin_dir}}', PLUGIN_DIR)
    .replaceAll('{{skills_dir}}', SKILLS_DIR)
    .replaceAll('{{agents_dir}}', AGENTS_DIR);
}

/**
 * Register the harness mapping and the poteto-mode rules.
 * @param ctx - the preset-scope context of the selected preset revision.
 */
export function apply(ctx) {
  const base = ctx.systemPrompt.getSectionOrder('DEPLOYMENT_PERSONA_PREFIX');
  const modeText = readText(MODE_SKILL, 'skills/poteto-mode/SKILL.md');
  const harnessText = readText(HARNESS_NOTES, 'harness/dsh.md');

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
    name: 'poteto:mode',
    order: base + 2,
    text: modeText === undefined ? FALLBACK_MODE : fillPaths(stripFrontmatter(modeText)).trim(),
    interpolate: false,
  }), 'poteto-mode.rules()');
}
