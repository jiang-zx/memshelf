#!/usr/bin/env node
import process from 'node:process';
import { DEFAULT_HUB_DIR, runDoctor, runInit, runScan, runSync } from './commands.js';

const VERSION = '0.1.0';

function printHelp(): void {
  console.log(`memshelf v${VERSION} — One shelf for every AI agent's memory.

Usage:
  memshelf scan                                    Read-only scan of local agent memory files
  memshelf init [--dry-run] [--dir] [--lang en|zh] Create hub, RW symlinks & RO snapshots (default: ${DEFAULT_HUB_DIR})
  memshelf sync [--dry-run] [--dir]                Refresh read-only auto-memory snapshots & symlinks
  memshelf doctor [--dir]                          Verify symlinks, RO snapshots & bloated files
  memshelf --help | --version                      Show help or version
`);
}

function getFlagValue(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return undefined;
  return args[idx + 1];
}

function main(): void {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === '--help' || command === '-h') {
    printHelp();
    return;
  }

  if (command === '--version' || command === '-v') {
    console.log(VERSION);
    return;
  }

  const dir = getFlagValue(args, '--dir');
  const dryRun = args.includes('--dry-run');
  const rawLang = getFlagValue(args, '--lang');
  const lang = rawLang === 'zh' || rawLang === 'zh-CN' ? 'zh' : 'en';

  switch (command) {
    case 'scan':
      runScan();
      break;
    case 'init':
      runInit({ dir, dryRun, lang });
      break;
    case 'sync':
      runSync({ dir, dryRun });
      break;
    case 'doctor':
      runDoctor(dir);
      break;
    default:
      console.error(`Unknown command: ${command}\n`);
      printHelp();
      process.exitCode = 1;
  }
}

main();
