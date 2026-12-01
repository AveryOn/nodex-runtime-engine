import { readFile } from 'node:fs/promises';
import * as path from 'node:path';

// console.log("001_nodejs_runtime_environment");


(async () => {
  const mockFilePath = path.join(import.meta.dirname, 'data.mock.txt')

  console.debug('currentMockFile', mockFilePath)

  const content = await readFile(mockFilePath, 'utf8');

  console.debug('content', content)
})()

while (true) {
  console.debug(Math.sqrt(Math.random()));
}
