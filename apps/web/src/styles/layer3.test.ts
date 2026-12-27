import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const stylesDir = fileURLToPath(new URL('.', import.meta.url));
const srcDir = dirname(stylesDir);

const css = readFileSync(join(stylesDir, 'tokens.css'), 'utf-8');

// Layer-2 categories a migrated component must route through Layer 3
// instead of referencing directly. --space-*, font families, and
// --motion-* are deliberately excluded - see apps/web/AGENTS.md § Design tokens.
const RESTRICTED_LAYER2 = /var\(\s*(--color-|--radius-|--shadow-|--control-height-|--focus-ring)/g;

function extractBlock(source: string, selectorPattern: RegExp): string {
  const selectorMatch = selectorPattern.exec(source);
  if (!selectorMatch) {
    throw new Error(`selector not found: ${selectorPattern}`);
  }
  const openBraceIndex = selectorMatch.index + selectorMatch[0].length;
  let depth = 1;
  let i = openBraceIndex;
  for (; i < source.length && depth > 0; i++) {
    if (source[i] === '{') depth++;
    else if (source[i] === '}') depth--;
  }
  return source.slice(openBraceIndex, i - 1);
}

// Components from before Layer 3, still to be migrated (§ 10.24). Only remove
// from this list: a new component gets its own Layer-3 group instead.
const NOT_MIGRATED_YET = [
  'components/ActionButton',
  'components/Checkbox',
  'entity/TaskCard',
  'features/ranking/EmptyState',
  'features/ranking/EnergyPicker',
  'features/ranking/InProgressBlock',
  'features/ranking/InProgressPage',
  'features/ranking/LocationPicker',
  'features/ranking/ParamsForm',
  'features/ranking/ResultsSlide',
  'features/ranking/ScoreBreakdown',
  'features/tasks/DurationPicker',
  'features/tasks/PriorityPicker',
  'features/tasks/TaskCreationForm',
  'features/tasks/TaskCreationPage',
  'features/tasks/TaskDetailPage',
  'features/tasks/TaskTreeItem',
  'features/tasks/TasksPage',
];

function layer3Groups(): { label: string; dir: string }[] {
  const block = extractBlock(css, /Layer 3: component tokens[\s\S]*?\*\/\s*:root\s*\{/);
  const groups: { label: string; dir: string }[] = [];
  // A group's heading names its folder under src/: components/, features/ or entity/.
  for (const match of block.matchAll(/\/\*\s*([^—*]+?)\s*—\s*((?:components|features|entity)\/\S+?)\s*\*\//g)) {
    groups.push({ label: match[1].trim(), dir: match[2].trim() });
  }
  return groups;
}

function moduleCssFiles(dir: string): string[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.module.css'))
    .map((f) => join(dir, f));
}

function dirsUsingLayer2Directly(): string[] {
  const dirs = ['components', 'entity', 'features'].flatMap((top) =>
    readdirSync(join(srcDir, top), { recursive: true, encoding: 'utf-8' })
      .filter((file) => file.endsWith('.module.css'))
      .map((file) => `${top}/${file.split(sep).join('/')}`)
      .filter((file) => readFileSync(join(srcDir, file), 'utf-8').match(RESTRICTED_LAYER2))
      .map((file) => file.slice(0, file.lastIndexOf('/')))
  );
  return [...new Set(dirs)].sort();
}

describe('Layer 3 component tokens', () => {
  const groups = layer3Groups();

  it('finds at least one migrated component group', () => {
    expect(groups.length).toBeGreaterThan(0);
  });

  it.each(groups)(
    'every group has a matching src/$dir directory ($label)',
    ({ dir }) => {
      expect(existsSync(join(srcDir, dir))).toBe(true);
    }
  );

  it.each(groups)(
    "$dir's module CSS references Layer 3 tokens only, not Layer 2 directly ($label)",
    ({ dir }) => {
      const dirPath = join(srcDir, dir);
      if (!existsSync(dirPath)) return; // already caught by the assertion above
      for (const file of moduleCssFiles(dirPath)) {
        const contents = readFileSync(file, 'utf-8');
        const violations = [...contents.matchAll(RESTRICTED_LAYER2)].map((m) => m[0]);
        expect(
          violations,
          `${file} references a Layer-2 token directly (${violations.join(', ')}) - ` +
            `migrated components must route through their own Layer-3 group instead. ` +
            `See documentation/DESIGN-TOKENS-BY-COMPONENT.md.`
        ).toEqual([]);
      }
    }
  );

  it('only components not migrated yet use Layer 2 directly', () => {
    const groupDirs = new Set(groups.map(({ dir }) => dir)); // checked one by one above
    expect(
      dirsUsingLayer2Directly().filter((dir) => !groupDirs.has(dir)),
      'New here: give the component its own Layer-3 group (apps/web/AGENTS.md § Design tokens). ' +
        'Missing here: it is migrated, so remove it from NOT_MIGRATED_YET.'
    ).toEqual([...NOT_MIGRATED_YET].sort());
  });
});
