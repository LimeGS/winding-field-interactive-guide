import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {cliCommand,CLI_IMAGE,CLI_VERSION,CENTER_ROI} from '../dist/cli-lab.js';
import {highlightShell} from '../dist/highlight.js';
import {sdkCommand} from '../dist/sdk-workbench.js';
import {runWithFakeDocker,splitRun} from './fake-docker.mjs';
// Run the page's commands with a recording docker; never execute the research CLI or download CT.
function commandsFor(options) {
 const {calls,cwd}=runWithFakeDocker(cliCommand(options));
 return calls.map(call=>{
  const {options:o,args}=splitRun(call,CLI_IMAGE);
  // As the reader, in the folder they run from, with nothing else mounted.
  assert.deepEqual(o,['--rm','--init','--gpus','all','--user',`${process.getuid()}:${process.getgid()}`,'-v',`${cwd}:/outputs`]);
  return args;
 });
}
assert.match(CLI_VERSION,/^\d+\.\d+\.\d+$/,'pin the image to a stable release');
assert.equal(CLI_VERSION.split('.')[0],'2','commands follow the 2.x flags');
assert.equal(CLI_IMAGE,`ghcr.io/limegs/winding-field-cli:${CLI_VERSION}`,'the default (GPU) image');
const value=(args,flag)=>args[args.indexOf(flag)+1];
// Default tab: build a field for the central third of PHerc. Paris 4. plan and run take
// the same flags, written out in full, with no shell variables.
assert(!/\$[A-Z{]/.test(cliCommand().replace(/^wf\(\).*\n.*\n/m,'')),'no shell variables');
const [plan,run]=commandsFor();
assert.equal(plan[0],'plan');assert.equal(run[0],'run');
assert.deepEqual(plan.slice(1),run.slice(1));
assert.match(value(run,'--source'),/^s3:\/\/vesuvius-challenge-open-data\/PHercParis4\/volumes\/20260411134726-2\.400um-0\.2m-78keV-masked\.zarr\/2$/);
assert.equal(value(run,'--voxel-um'),'9.6','the scan has no units; plan refuses without it');
const roi=run.slice(run.indexOf('--roi')+1,run.indexOf('--roi')+7).map(Number);
assert.deepEqual(roi.join(' '),CENTER_ROI);
// The central third of the 9.6 µm level (Z 18948, Y and X 8172 voxels) on each axis.
for(const [i,size] of [[0,18948],[2,8172],[4,8172]])assert.deepEqual([roi[i],roi[i+1]],[Math.round(size/3),Math.round(2*size/3)]);
assert(run.includes('--bounded-preparation'),'without it the native maps are dense: terabytes');
assert.equal(value(run,'--field-spacing-um'),'307.2');assert.equal(value(run,'--until'),'field');
assert.equal(value(run,'--output'),'runs/paris4-center');
// Defaults stay out: --device and --ct-mode are auto; stride must stay 1 for Qual V2.
for(const flag of ['--device','--ct-mode','--stride','--level'])assert(!run.includes(flag),flag);
const [mesh,flatten]=commandsFor({tab:'field'});
assert.deepEqual(mesh,['prepared','mesh','--config','paris4-remote.json','--output','runs/paris4-W-60']);
assert.equal(flatten[0],'export-sheets');
assert.equal(value(flatten,'--mesh-bundle'),value(mesh,'--output'));
// 2.0 default: the render-ct sheet route. Lane-selecting flags would pick an experimental lane,
// and settings that route does not read (ct/raster workers, memory_gib) are refused.
for(const flag of ['--flattening-solver','--scope','--flattening-method','--flattening-config','--ct-workers','--raster-workers'])assert(!flatten.includes(flag),flag);
assert.equal(value(flatten,'--pitch-um'),'9.6');assert.equal(value(flatten,'--workers'),'4');
assert.match(value(flatten,'--source'),/PHercParis4\/volumes\/20260411134726-2\.400um/);
assert.match(value(flatten,'--source'),/\.zarr\/2$/);
assert.equal(value(flatten,'--voxel-um'),'9.6');
assert.equal(value(flatten,'--level'),'0');
// 2.0 always writes TIFXYZ and rejects the removed 1.x flags.
for(const flag of ['--export-tifxyz','--no-export-tifxyz'])assert(!flatten.includes(flag),flag);
assert(!flatten.includes('--levels'),'mesh bundle already binds the raw levels');
assert.deepEqual(commandsFor({tab:'field',action:'mesh'}),[mesh]);
const config=JSON.parse(readFileSync(new URL('../dist/examples/paris4-remote.json',import.meta.url)));
assert.equal(config.field.kind,'zarr-v2');
assert.equal(config.field.support_policy,'stored');
assert.match(config.field.url,/\/resolve\/6753c9812ec8c455401da69b4e758769e565e39f\/field.json$/);
assert.deepEqual(config.geometry.shape_zyx,[593,256,256]);
assert.equal(config.geometry.voxel_um*config.geometry.spacing_xyz[0],307.2);
assert.equal(config.levels.length,1);
assert(Math.abs(config.levels[0]/config.geometry.sheet_step+60)<1e-12);
assert.equal(Number(value(flatten,'--pitch-um')),Number(value(flatten,'--voxel-um')),'flat image at the CT scale');
assert.equal(config.geometry.voxel_um,Number(value(flatten,'--voxel-um')));
const demo=commandsFor({tab:'demo'});
assert.equal(demo[0][0],'doctor');assert.deepEqual(demo[1],['demo','--output','runs/demo']);
// Colouring wraps words in spans and changes no character of what the reader copies.
const unhtml=html=>html.replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&');
const all=[cliCommand(),cliCommand({tab:'field'}),cliCommand({tab:'field',action:'mesh'}),cliCommand({tab:'demo'}),...['setup','mesh','compare'].flatMap(tab=>[sdkCommand(tab,'plan'),sdkCommand(tab,'run')])];
for(const command of all)assert.equal(unhtml(highlightShell(command)),command);
assert.match(highlightShell(cliCommand()),/<span class="tok-cmd">wf<\/span> <span class="tok-sub">run<\/span>/);
assert.match(highlightShell(cliCommand()),/<span class="tok-flag">--bounded-preparation<\/span>/);
assert.match(highlightShell(cliCommand()),/<span class="tok-num">307\.2<\/span>/);
console.log('Passed: field-building plan/run (central third, bounded, no variables), extraction/flatten command arguments and shell quoting, immutable field config, W calibration, field/CT/output units, mesh-only action, synthetic demo and colouring that keeps the text.');
