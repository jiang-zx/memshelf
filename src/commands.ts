import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BLOAT_THRESHOLD_BYTES,
  expandHome,
  formatBytes,
  isExcluded,
  scanAllAgents,
  type TargetInspection,
} from './registry.js';

export const DEFAULT_HUB_DIR = '~/.memshelf';

const TEMPLATES_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'templates',
);

function loadTemplate(...segments: string[]): string {
  return fs.readFileSync(path.join(TEMPLATES_DIR, ...segments), 'utf8');
}

function makeWritableRecursive(targetPath: string): void {
  let lstat: fs.Stats;
  try {
    lstat = fs.lstatSync(targetPath);
  } catch {
    return;
  }
  if (lstat.isSymbolicLink()) return;
  if (lstat.isDirectory()) {
    fs.chmodSync(targetPath, 0o755);
    for (const entry of fs.readdirSync(targetPath)) {
      makeWritableRecursive(path.join(targetPath, entry));
    }
  } else {
    fs.chmodSync(targetPath, 0o644);
  }
}

function makeReadOnlyRecursive(targetPath: string): void {
  const lstat = fs.lstatSync(targetPath);
  if (lstat.isSymbolicLink()) return;
  if (lstat.isDirectory()) {
    for (const entry of fs.readdirSync(targetPath)) {
      makeReadOnlyRecursive(path.join(targetPath, entry));
    }
    fs.chmodSync(targetPath, 0o555);
  } else {
    fs.chmodSync(targetPath, 0o444);
  }
}

function copyFilteredRecursive(
  rootSrc: string,
  src: string,
  dst: string,
  excludePatterns: string[],
  isRoot = true,
): boolean {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    if (isRoot) {
      fs.mkdirSync(dst, { recursive: true });
    }
    let copiedAny = false;
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
      const childSrc = path.join(src, entry.name);
      const rel = path.relative(rootSrc, childSrc);
      if (isExcluded(rel, entry.name, excludePatterns)) continue;
      if (
        copyFilteredRecursive(
          rootSrc,
          childSrc,
          path.join(dst, entry.name),
          excludePatterns,
          false,
        )
      ) {
        copiedAny = true;
      }
    }
    return isRoot || copiedAny;
  } else if (stat.isFile()) {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
    return true;
  }
  return false;
}

function syncTargets(
  results: TargetInspection[],
  rulesDir: string,
  autoDir: string,
  dryRun: boolean,
): { linkedCount: number; snapshotCount: number; skippedCount: number } {
  const prefix = dryRun ? '[DRY-RUN] ' : '';
  let linkedCount = 0;
  let snapshotCount = 0;
  let skippedCount = 0;

  for (const item of results) {
    if (!item.exists) {
      skippedCount += 1;
      continue;
    }

    const dstDir = item.kind === 'rule' ? rulesDir : autoDir;
    const dstPath = path.join(dstDir, item.linkName);

    if (item.writable) {
      if (!dryRun) {
        let existingStat: fs.Stats | null = null;
        try {
          existingStat = fs.lstatSync(dstPath);
        } catch {
          existingStat = null;
        }

        if (existingStat) {
          if (existingStat.isSymbolicLink()) {
            fs.unlinkSync(dstPath);
          } else {
            console.log(`[WARN] Skipped non-symlink existing path: ${dstPath}`);
            continue;
          }
        }

        const symlinkType = item.isDirectory ? 'dir' : 'file';
        fs.mkdirSync(path.dirname(dstPath), { recursive: true });
        fs.symlinkSync(item.resolvedPath, dstPath, symlinkType);
      }

      linkedCount += 1;
      console.log(`${prefix}[LINK:RW] ${dstPath} -> ${item.resolvedPath}`);
    } else {
      if (!dryRun) {
        let existingStat: fs.Stats | null = null;
        try {
          existingStat = fs.lstatSync(dstPath);
        } catch {
          existingStat = null;
        }

        if (existingStat) {
          if (existingStat.isSymbolicLink()) {
            fs.unlinkSync(dstPath);
          } else {
            makeWritableRecursive(dstPath);
            fs.rmSync(dstPath, { recursive: true, force: true });
          }
        }

        fs.mkdirSync(path.dirname(dstPath), { recursive: true });
        copyFilteredRecursive(item.resolvedPath, item.resolvedPath, dstPath, item.exclude);
        makeReadOnlyRecursive(dstPath);
      }

      snapshotCount += 1;
      console.log(`${prefix}[SNAP:RO] ${dstPath} <- ${item.resolvedPath} (read-only copy)`);
    }
  }

  return { linkedCount, snapshotCount, skippedCount };
}

export function runScan(): void {
  const results = scanAllAgents();
  const found = results.filter((r) => r.exists);
  const missingCount = results.length - found.length;

  console.log('\nmemshelf scan (read-only)\n');

  if (found.length === 0) {
    console.log('No registered agent memory files found on this machine.');
    return;
  }

  for (const item of found) {
    const tag = item.kind === 'rule' ? '[RULE]' : item.writable ? '[AUTO:RW]' : '[AUTO:RO]';
    const meta = item.isDirectory
      ? `${formatBytes(item.sizeBytes)}, ${item.fileCount ?? 0} files`
      : `${formatBytes(item.sizeBytes)}, ${item.lineCount ?? 0} lines`;
    const notePart = item.note ? ` · ${item.note}` : '';
    const warn = item.sizeBytes >= BLOAT_THRESHOLD_BYTES ? '  <-- >10KB' : '';
    console.log(
      `${tag.padEnd(10)} ${item.agentName.padEnd(20)} ${item.rawPath.padEnd(42)} (${meta}${notePart})${warn}`,
    );
  }

  console.log(
    `\nSummary: ${found.length} found, ${missingCount} not present. Zero files modified.`,
  );
}

export interface InitOptions {
  dir?: string;
  dryRun?: boolean;
  lang?: 'en' | 'zh';
}

export function runInit(options: InitOptions): void {
  const hubDir = expandHome(options.dir ?? DEFAULT_HUB_DIR);
  const dryRun = Boolean(options.dryRun);

  const looksLikeSourceRepo =
    fs.existsSync(path.join(hubDir, 'package.json')) ||
    (fs.existsSync(path.join(hubDir, '.git')) && !fs.existsSync(path.join(hubDir, 'baseline.md')));
  if (looksLikeSourceRepo) {
    console.error(
      `[ABORT] Refusing to initialize inside a source repository (${hubDir}). Pass --dir <path> to choose a different folder.`,
    );
    process.exitCode = 1;
    return;
  }

  const rulesDir = path.join(hubDir, 'rules');
  const autoDir = path.join(hubDir, 'auto-memories');
  const archiveDir = path.join(hubDir, 'archive');

  const prefix = dryRun ? '[DRY-RUN] ' : '';
  console.log(`\n${prefix}Initializing memshelf hub at: ${hubDir}\n`);

  if (!dryRun) {
    fs.mkdirSync(rulesDir, { recursive: true });
    fs.mkdirSync(autoDir, { recursive: true });
    fs.mkdirSync(archiveDir, { recursive: true });
  }

  const results = scanAllAgents();
  const { linkedCount, snapshotCount, skippedCount } = syncTargets(
    results,
    rulesDir,
    autoDir,
    dryRun,
  );

  const lang = options.lang === 'zh' ? 'zh' : 'en';
  const templateFiles: Array<{ filePath: string; content: string }> = [
    {
      filePath: path.join(hubDir, 'AGENTS.md'),
      content: loadTemplate(lang, 'AGENTS.md'),
    },
    {
      filePath: path.join(hubDir, 'baseline.md'),
      content: loadTemplate(lang, 'baseline.md'),
    },
    {
      filePath: path.join(hubDir, '.agents', 'skills', 'memshelf-init', 'SKILL.md'),
      content: loadTemplate(lang, 'skills', 'memshelf-init', 'SKILL.md'),
    },
    {
      filePath: path.join(hubDir, '.agents', 'skills', 'memshelf-curate', 'SKILL.md'),
      content: loadTemplate(lang, 'skills', 'memshelf-curate', 'SKILL.md'),
    },
    {
      filePath: path.join(hubDir, '.gitignore'),
      content: loadTemplate('gitignore'),
    },
  ];

  for (const tpl of templateFiles) {
    if (fs.existsSync(tpl.filePath)) {
      console.log(`${prefix}[KEEP] ${tpl.filePath} (already exists)`);
      continue;
    }
    if (!dryRun) {
      fs.mkdirSync(path.dirname(tpl.filePath), { recursive: true });
      fs.writeFileSync(tpl.filePath, tpl.content, 'utf8');
    }
    console.log(`${prefix}[CREATE] ${tpl.filePath}`);
  }

  const claudeSkillsLink = path.join(hubDir, '.claude', 'skills');
  const relativeAgentsSkills = path.join('..', '.agents', 'skills');
  let claudeLinkExists = false;
  try {
    fs.lstatSync(claudeSkillsLink);
    claudeLinkExists = true;
  } catch {
    claudeLinkExists = false;
  }
  if (claudeLinkExists) {
    console.log(`${prefix}[KEEP] ${claudeSkillsLink} (already exists)`);
  } else {
    if (!dryRun) {
      fs.mkdirSync(path.dirname(claudeSkillsLink), { recursive: true });
      fs.symlinkSync(relativeAgentsSkills, claudeSkillsLink, 'dir');
    }
    console.log(`${prefix}[LINK:SKILL] ${claudeSkillsLink} -> ${relativeAgentsSkills}`);
  }

  console.log(
    `\n${prefix}Done: ${linkedCount} linked (RW), ${snapshotCount} snapshotted (RO), ${skippedCount} skipped. Original agent files were not modified.`,
  );
}

export interface SyncOptions {
  dir?: string;
  dryRun?: boolean;
}

export function runSync(options: SyncOptions): void {
  const hubDir = expandHome(options.dir ?? DEFAULT_HUB_DIR);
  const dryRun = Boolean(options.dryRun);

  if (!fs.existsSync(hubDir)) {
    console.error(`Hub not found at ${hubDir}. Run "memshelf init" first.`);
    process.exitCode = 1;
    return;
  }

  const rulesDir = path.join(hubDir, 'rules');
  const autoDir = path.join(hubDir, 'auto-memories');
  const prefix = dryRun ? '[DRY-RUN] ' : '';

  console.log(`\n${prefix}Syncing memshelf hub at: ${hubDir}\n`);

  if (!dryRun) {
    fs.mkdirSync(rulesDir, { recursive: true });
    fs.mkdirSync(autoDir, { recursive: true });
  }

  const results = scanAllAgents();
  const { linkedCount, snapshotCount, skippedCount } = syncTargets(
    results,
    rulesDir,
    autoDir,
    dryRun,
  );

  console.log(
    `\n${prefix}Synced: ${linkedCount} linked (RW), ${snapshotCount} read-only snapshots refreshed, ${skippedCount} skipped.`,
  );
}

export function runDoctor(dir?: string): void {
  const hubDir = expandHome(dir ?? DEFAULT_HUB_DIR);
  console.log(`\nmemshelf doctor: ${hubDir}\n`);

  if (!fs.existsSync(hubDir)) {
    console.log(`Hub not found at ${hubDir}. Run "memshelf init" first.`);
    process.exitCode = 1;
    return;
  }

  const targetMap = new Map<string, TargetInspection>();
  for (const item of scanAllAgents()) {
    const key = `${item.kind === 'rule' ? 'rules' : 'auto-memories'}/${item.linkName}`;
    targetMap.set(key, item);
  }

  let brokenCount = 0;
  let healthyCount = 0;
  let bloatedCount = 0;
  let warnCount = 0;

  const checkDir = (sub: 'rules' | 'auto-memories', currentDir: string, relPrefix = ''): void => {
    for (const name of fs.readdirSync(currentDir)) {
      if (name === '.DS_Store') continue;
      const relKey = relPrefix ? `${relPrefix}/${name}` : name;
      const key = `${sub}/${relKey}`;
      const fullPath = path.join(currentDir, name);
      const lstat = fs.lstatSync(fullPath);
      const spec = targetMap.get(key);

      if (!spec && sub === 'rules' && !lstat.isSymbolicLink() && lstat.isDirectory()) {
        checkDir(sub, fullPath, relKey);
        continue;
      }

      const expectWritable = spec ? spec.writable : sub === 'rules';

      if (expectWritable) {
        if (!lstat.isSymbolicLink()) {
          warnCount += 1;
          console.log(`[WARN]     ${key} expected symlink (RW), found regular path`);
          continue;
        }
        const target = fs.readlinkSync(fullPath);
        let stat: fs.Stats;
        try {
          stat = fs.statSync(fullPath);
        } catch (err) {
          const code = (err as NodeJS.ErrnoException).code;
          if (code === 'EPERM' || code === 'EACCES') {
            warnCount += 1;
            console.log(`[SKIP:PERM] ${key} -> ${target} (blocked by current sandbox/permissions)`);
            continue;
          }
          brokenCount += 1;
          console.log(`[BROKEN]   ${key} -> ${target}`);
          continue;
        }
        healthyCount += 1;
        if (stat.isFile() && stat.size >= BLOAT_THRESHOLD_BYTES) {
          bloatedCount += 1;
          console.log(`[BLOAT]    ${key} (${formatBytes(stat.size)}) -> ${target}`);
        } else {
          console.log(`[OK:LINK]  ${key} -> ${target}`);
        }
      } else {
        if (lstat.isSymbolicLink()) {
          warnCount += 1;
          console.log(
            `[WARN]     ${key} is a live symlink for a read-only source — run "memshelf sync" to convert to read-only copy`,
          );
          continue;
        }
        const isReadOnly = (lstat.mode & 0o222) === 0;
        if (!isReadOnly) {
          warnCount += 1;
          console.log(
            `[WARN]     ${key} snapshot is writable — run "memshelf sync" to lock read-only permissions`,
          );
          continue;
        }
        healthyCount += 1;
        console.log(`[OK:SNAP]  ${key} (read-only snapshot copy)`);
      }
    }
  };

  for (const sub of ['rules', 'auto-memories'] as const) {
    const folder = path.join(hubDir, sub);
    if (!fs.existsSync(folder)) continue;
    checkDir(sub, folder);
  }

  const hasGitignore = fs.existsSync(path.join(hubDir, '.gitignore'));
  console.log(
    `\nHealth: ${healthyCount} healthy, ${brokenCount} broken, ${warnCount} warnings, ${bloatedCount} bloated (>10KB), .gitignore=${hasGitignore ? 'present' : 'MISSING'}.`,
  );

  if (brokenCount > 0) {
    process.exitCode = 1;
  }
}
