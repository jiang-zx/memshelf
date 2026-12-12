import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface MemoryTarget {
  linkName: string;
  path: string;
  writable?: boolean;
  note?: string;
  exclude?: string[];
}

export interface AgentDefinition {
  id: string;
  name: string;
  rules: MemoryTarget[];
  autoMemories: MemoryTarget[];
}

export interface AgentRegistry {
  version: number;
  defaultExclude?: string[];
  agents: AgentDefinition[];
}

export interface TargetInspection {
  agentId: string;
  agentName: string;
  kind: 'rule' | 'auto-memory';
  writable: boolean;
  note?: string;
  exclude: string[];
  linkName: string;
  rawPath: string;
  resolvedPath: string;
  exists: boolean;
  isDirectory: boolean;
  sizeBytes: number;
  lineCount?: number;
  fileCount?: number;
}

export const BLOAT_THRESHOLD_BYTES = 10 * 1024; // 10 KB
const FALLBACK_EXCLUDE = ['.git', '.DS_Store'];

export function expandHome(inputPath: string): string {
  if (inputPath === '~') return os.homedir();
  if (inputPath.startsWith('~/')) {
    return path.join(os.homedir(), inputPath.slice(2));
  }
  return path.resolve(inputPath);
}

export function loadRegistry(): AgentRegistry {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const registryPath = path.resolve(currentDir, '..', 'registry', 'agents.json');
  const raw = fs.readFileSync(registryPath, 'utf8');
  return JSON.parse(raw) as AgentRegistry;
}

function globToRegex(pattern: string): RegExp {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${escaped}$`);
}

export function isExcluded(relPath: string, entryName: string, patterns: string[]): boolean {
  const normalizedRel = relPath.split(path.sep).join('/');
  for (const pattern of patterns) {
    const regex = globToRegex(pattern);
    if (pattern.includes('/')) {
      if (regex.test(normalizedRel)) return true;
    } else if (regex.test(entryName) || regex.test(normalizedRel)) {
      return true;
    }
  }
  return false;
}

function getDirStats(
  rootDir: string,
  currentDir: string,
  excludePatterns: string[],
): { sizeBytes: number; fileCount: number } {
  let sizeBytes = 0;
  let fileCount = 0;

  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(currentDir, { withFileTypes: true });
  } catch {
    return { sizeBytes: 0, fileCount: 0 };
  }

  for (const entry of entries) {
    const full = path.join(currentDir, entry.name);
    const rel = path.relative(rootDir, full);
    if (isExcluded(rel, entry.name, excludePatterns)) continue;

    if (entry.isDirectory()) {
      const sub = getDirStats(rootDir, full, excludePatterns);
      sizeBytes += sub.sizeBytes;
      fileCount += sub.fileCount;
    } else if (entry.isFile()) {
      try {
        const stat = fs.statSync(full);
        sizeBytes += stat.size;
        fileCount += 1;
      } catch {
        // ignore unreadable entries
      }
    }
  }
  return { sizeBytes, fileCount };
}

export function inspectTarget(
  agent: AgentDefinition,
  target: MemoryTarget,
  kind: 'rule' | 'auto-memory',
  defaultExclude: string[],
): TargetInspection {
  const resolvedPath = expandHome(target.path);
  const writable = kind === 'rule' ? (target.writable ?? true) : (target.writable ?? false);
  const exclude = Array.from(new Set([...defaultExclude, ...(target.exclude ?? [])]));

  let stat: fs.Stats | null = null;
  try {
    stat = fs.statSync(resolvedPath);
  } catch {
    stat = null;
  }

  if (!stat) {
    return {
      agentId: agent.id,
      agentName: agent.name,
      kind,
      writable,
      note: target.note,
      exclude,
      linkName: target.linkName,
      rawPath: target.path,
      resolvedPath,
      exists: false,
      isDirectory: false,
      sizeBytes: 0,
    };
  }

  if (stat.isDirectory()) {
    const dirStats = getDirStats(resolvedPath, resolvedPath, exclude);
    return {
      agentId: agent.id,
      agentName: agent.name,
      kind,
      writable,
      note: target.note,
      exclude,
      linkName: target.linkName,
      rawPath: target.path,
      resolvedPath,
      exists: true,
      isDirectory: true,
      sizeBytes: dirStats.sizeBytes,
      fileCount: dirStats.fileCount,
    };
  }

  let lineCount = 0;
  try {
    const content = fs.readFileSync(resolvedPath, 'utf8');
    lineCount = content.length === 0 ? 0 : content.split(/\r?\n/).length;
  } catch {
    lineCount = 0;
  }

  return {
    agentId: agent.id,
    agentName: agent.name,
    kind,
    writable,
    note: target.note,
    exclude,
    linkName: target.linkName,
    rawPath: target.path,
    resolvedPath,
    exists: true,
    isDirectory: false,
    sizeBytes: stat.size,
    lineCount,
  };
}

export function scanAllAgents(): TargetInspection[] {
  const registry = loadRegistry();
  const defaultExclude = registry.defaultExclude ?? FALLBACK_EXCLUDE;
  const results: TargetInspection[] = [];

  for (const agent of registry.agents) {
    for (const rule of agent.rules) {
      results.push(inspectTarget(agent, rule, 'rule', defaultExclude));
    }
    for (const mem of agent.autoMemories) {
      results.push(inspectTarget(agent, mem, 'auto-memory', defaultExclude));
    }
  }

  return results;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}
