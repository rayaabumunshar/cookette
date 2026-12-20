// Fails when the backend and mobile copies of the shared API types differ.
// Canonical file: backend/src/contracts/api-types.ts -> copy to mobile/src/api/types.ts.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const backendPath = join(root, 'backend', 'src', 'contracts', 'api-types.ts');
const mobilePath = join(root, 'mobile', 'src', 'api', 'types.ts');

const read = (path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');

if (!existsSync(backendPath)) {
  console.error(`check-contracts: missing ${backendPath}`);
  process.exit(1);
}
if (!existsSync(mobilePath)) {
  console.warn('check-contracts: mobile/src/api/types.ts does not exist yet (created by COOK-17); skipping.');
  process.exit(0);
}

const backend = read(backendPath);
const mobile = read(mobilePath);

if (backend === mobile) {
  console.log('check-contracts: backend and mobile API types are identical.');
  process.exit(0);
}

const a = backend.split('\n');
const b = mobile.split('\n');
let line = 0;
while (line < Math.max(a.length, b.length) && a[line] === b[line]) line += 1;

console.error('check-contracts: backend/src/contracts/api-types.ts and mobile/src/api/types.ts differ.');
console.error(`First difference at line ${line + 1}:`);
console.error(`  backend: ${a[line] ?? '(end of file)'}`);
console.error(`  mobile : ${b[line] ?? '(end of file)'}`);
console.error('Fix: copy backend/src/contracts/api-types.ts over mobile/src/api/types.ts.');
process.exit(1);
