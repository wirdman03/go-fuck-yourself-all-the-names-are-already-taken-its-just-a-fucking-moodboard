import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';import path from 'node:path';import {promises as fs} from 'node:fs';import {createHash} from 'node:crypto';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),require=createRequire(path.join(root,'server/package.json')),esbuild=require('esbuild');
await esbuild.build({absWorkingDir:root,entryPoints:['server/collaboration.mjs'],bundle:true,format:'iife',globalName:'MoodboardCollaboration',platform:'browser',outfile:'vendor/collaboration.js'});
const hash=async name=>createHash('sha256').update(await fs.readFile(path.join(root,name))).digest('hex');
await fs.writeFile(path.join(root,'vendor/collaboration-build.json'),JSON.stringify({yjs:require('yjs/package.json').version,esbuild:esbuild.version,adapterSHA256:await hash('server/collaboration.mjs'),bundleSHA256:await hash('vendor/collaboration.js')},null,2)+'\n');
console.log('Collaboration browser bundle and manifest rebuilt.');
