import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {sdkCommand,SDK_IMAGE,SDK_VERSION,INK_FUNCTION} from '../dist/sdk-workbench.js';
import {runWithFakeDocker,splitRun} from './fake-docker.mjs';

assert.match(SDK_VERSION,/^\d+\.\d+\.\d+$/,'pin the image to a stable release');
assert.equal(SDK_IMAGE,`ghcr.io/limegs/ink-sdk:${SDK_VERSION}`,'the default (GPU) image');

// Each tab after Install & check runs in the same terminal, so ink() is already defined.
function inkCalls(command,prepare){
  const {calls,cwd}=runWithFakeDocker(INK_FUNCTION+'\n'+command,prepare);
  return calls.map(call=>{
    const {options,args}=splitRun(call,SDK_IMAGE);
    // As the reader, in the folder they run from, with the weights in a named volume.
    assert.deepEqual(options,['--rm','--gpus','all','--user',`${process.getuid()}:${process.getgid()}`,'-v',`${cwd}:/work`,'-v','ink-sdk-models:/models']);
    return args;
  });
}
const value=(args,flag)=>args[args.indexOf(flag)+1];

const setup=sdkCommand('setup');
assert(setup.startsWith('# Once per terminal')&&setup.includes(INK_FUNCTION));
assert.deepEqual(inkCalls(setup.replace(INK_FUNCTION,'')),[['fetch','--profile','ink_9um@reader-v3'],['doctor']]);

const [plan]=inkCalls(sdkCommand('compare','plan'));
const run=inkCalls(sdkCommand('compare','run'));
assert.deepEqual(run[0],['fetch'],'running every profile needs every profile’s weights');
assert.equal(plan[0],'battery');assert(plan.includes('--dry-run'));assert(!run[1].includes('--dry-run'));
for(const x of [plan,run[1]]){assert.equal(value(x,'--voxel-um'),'9.6');assert.equal(value(x,'--surface-volume'),'runs/paris4-ink/render');assert(!x.includes('--profile'));assert.equal(value(x,'--centres'),'0');}
assert.deepEqual(plan.filter(x=>x!=='--dry-run'),run[1]);
console.log('Passed: pinned image, ink() runs as the reader in this folder, setup, comparison flags and plan/run toggle. No model inference or download executed.');

// The handoff must resolve a real exported tile, including paths with spaces.
// 2.0 exports one TIFXYZ per connected piece: level-0000/component-*/tifxyz.
const tile='exports/paris4-W-60/level-0000/component-000000000001 main/tifxyz';
const CT='s3://vesuvius-challenge-open-data/PHercParis4/volumes/20260411134726-2.400um-0.2m-78keV-masked.zarr/2';
// Several pieces: a small fragment listed first must not be picked over the main piece.
const fragment='exports/paris4-W-60/level-0000/component-000000000000/tifxyz';
const [crop,copy,infer]=inkCalls(sdkCommand('mesh'),cwd=>{for(const [dir,size] of [[fragment,10],[tile,1000]]){mkdirSync(join(cwd,dir),{recursive:true});writeFileSync(join(cwd,dir,'meta.json'),'{}');writeFileSync(join(cwd,dir,'x.tif'),Buffer.alloc(size));}});
// A 1024 x 1024 window of the main piece keeps the first run to ~0.3 GB of CT.
assert.deepEqual(crop,['crop','--tifxyz',tile,'--size','1024','--out','crops/paris4-W-60'],'crop the main piece, not a fragment');
assert.deepEqual(copy,['ct-copy','--tifxyz','crops/paris4-W-60','--source',CT,'--voxel-um','9.6','--out','data/ct.zarr'],'2.0 meta.json records no CT address');
assert.equal(infer[0],'infer');assert.equal(value(infer,'--tifxyz'),'crops/paris4-W-60');
assert.equal(value(infer,'--ct'),'data/ct.zarr');
assert.equal(value(infer,'--profile'),'ink_9um@reader-v3');
assert.equal(value(infer,'--out'),'runs/paris4-ink');
// The image supplies the renderer, VILLA and its interpreter; the page must not.
for(const flag of ['--renderer','--villa','--python'])assert(!infer.includes(flag),flag);
console.log('Passed: mesh-to-ink handoff crops the largest exported piece, copies only the crop’s CT from the given scan and infers on it, with space-safe quoting.');
