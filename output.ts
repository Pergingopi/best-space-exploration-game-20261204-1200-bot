// The output folder: cleared without ever removing the folder itself (the
// grader mounts it), and every file left at mode 0644, every directory at
// 0755, so the grader, which runs as another user, can read them.

import { chmodSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';

/** Clear a directory's contents without removing the directory itself. */
export function clearContents(dir: string): void {
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    return;
  }
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

/** Count the files under a directory, and set every file to 0644, every directory to 0755. */
export function normalizeModes(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  const stack: string[] = [dir];
  while (stack.length > 0) {
    const current = stack.pop()!;
    chmodSync(current, 0o755);
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) stack.push(path);
      else if (entry.isFile()) {
        files += 1;
        bytes += statSync(path).size;
        chmodSync(path, 0o644);
      }
    }
  }
  return { files, bytes };
}
