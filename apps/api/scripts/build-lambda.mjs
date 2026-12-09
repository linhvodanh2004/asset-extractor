import { build } from 'esbuild';
import { zipSync } from 'fflate';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const api = fileURLToPath(new URL('../', import.meta.url));
const output = fileURLToPath(new URL('../../../dist/releases/', import.meta.url));
const require = createRequire(import.meta.url);

await mkdir(output, { recursive: true });
const bundle = await build({
  absWorkingDir: api,
  entryPoints: { index: 'src/lambda.ts', authorizer: 'src/origin-authorizer.ts' },
  outdir: output,
  outExtension: { '.js': '.cjs' },
  write: false,
  legalComments: 'inline',
  bundle: true,
  platform: 'node',
  target: 'node24',
  format: 'cjs',
  external: ['swagger-ui-dist/*'],
});

// Express serves these files from disk, including when invoked in Lambda.
const swagger = createRequire(require.resolve('swagger-ui-express'));
const assetsDir = dirname(swagger.resolve('swagger-ui-dist/absolute-path'));
const entries = Object.fromEntries(bundle.outputFiles.map(file => [relative(output, file.path), file.contents]));
for (const entry of await readdir(assetsDir, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const path = join(entry.parentPath, entry.name);
  const key = relative(assetsDir, path).split(sep).join('/');
  entries['node_modules/swagger-ui-dist/' + key] = await readFile(path);
}
const archive = join(output, 'asset-extractor-lambda.zip');
await writeFile(archive, zipSync(entries, { level: 6, mtime: new Date(2000, 0, 1) }));
console.log(archive);
