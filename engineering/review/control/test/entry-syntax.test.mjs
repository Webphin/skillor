import test from 'node:test';
import {execFileSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
test('every controller entry point parses, including run.mjs',()=>{
 const dir=fileURLToPath(new URL('../',import.meta.url));
 for(const file of readdirSync(dir).filter(x=>x.endsWith('.mjs')))execFileSync(process.execPath,['--check',file],{cwd:dir,stdio:'pipe'});
});
