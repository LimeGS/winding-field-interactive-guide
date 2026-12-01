import { highlightShell } from './highlight.js?v=20261130-cli202';
import { CT_VOLUMES, CT_SCAN } from './cli-lab.js?v=20261130-cli202';
// The official release image: GPU (CUDA) by default; the same tag with -cpu runs without a GPU.
export const SDK_VERSION = '0.1.1';
export const SDK_IMAGE = `ghcr.io/limegs/ink-sdk:${SDK_VERSION}`;
// One line per terminal: ink-sdk, VILLA and the renderer, run as you in this folder.
export const INK_FUNCTION = `ink() { docker run --rm --gpus all --user "$(id -u):$(id -g)" -v "$PWD:/work" \\\n  -v ink-sdk-models:/models ${SDK_IMAGE} "$@"; }`;
export function sdkCommand(tab='mesh',action='plan') {
  if(tab==='setup')return [
    '# Once per terminal: the official ink-sdk image',
    INK_FUNCTION,
    '',
    '# Reader V3’s weights, kept in the ink-sdk-models volume',
    'ink fetch --profile ink_9um@reader-v3',
    'ink doctor'
  ].join('\n');
  if(tab==='mesh')return [
    '# 1. Find the first exported surface piece',
    'TILE="$(dirname "$(find exports/paris4-W-60/level-0000 \\',
    "  -type f -path '*/tifxyz/meta.json' -print -quit)\")\"",
    '',
    '# 2. Copy only the CT around it, from the same scan as the export.',
    '#    Large: an estimated 50 GB for the whole piece; read the warning below.',
    'ink ct-copy \\',
    '  --tifxyz "$TILE" \\',
    `  --source ${CT_VOLUMES}/${CT_SCAN} \\`,
    '  --voxel-um 9.6 \\',
    '  --out data/ct.zarr',
    '',
    '# 3. Render its depth stack and run the ink model',
    'ink infer \\',
    '  --profile ink_9um@reader-v3 \\',
    '  --tifxyz "$TILE" \\',
    '  --ct data/ct.zarr \\',
    '  --out runs/paris4-ink'
  ].join('\n');
  const command=['ink battery \\','  --surface-volume runs/paris4-ink/render \\','  --voxel-um 9.6 \\','  --centres 0 \\','  --steps 1 \\','  --out runs/ink-comparison'].join('\n');
  return action==='plan'?command+' \\\n  --dry-run':'# Every model’s weights (about 7 GB), once\nink fetch\n\n'+command;
}
export function initSdkWorkbench() {
 const root=document.getElementById('ink-sdk-guide');if(!root)return;
 let tab='setup';const tabs=[...root.querySelectorAll('[data-sdk-tab]')],action=root.querySelector('#sdk-action');
 function render(){
  tabs.forEach(b=>{const selected=b.dataset.sdkTab===tab;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;});
  root.querySelector('#sdk-panel').setAttribute('aria-labelledby','sdk-tab-'+tab);
  root.querySelector('#sdk-heading').textContent=tab==='mesh'?'From the exported mesh to an ink map.':tab==='setup'?'Install ink-sdk and download Reader V3.':'Compare ink models on your scroll.';
  root.querySelector('#sdk-description').textContent=tab==='mesh'?'Run in the same folder and terminal as the geometry commands, after Install. Step 1 finds the first exported surface piece, step 2 copies the CT around it, and step 3 renders its depth stack and runs Reader V3 in both depth directions.':tab==='setup'?'Run these in the same folder as the geometry commands. The image already holds ink-sdk, VILLA’s inference code and the renderer; fetch downloads Reader V3’s weights and doctor checks everything.':'Run “From this mesh” first, then compare every compatible profile on its saved 9.6 µm depth stack. Use separately prepared inputs for other resolutions.';
  root.querySelector('#sdk-fields').hidden=tab!=='compare';
  root.querySelector('#sdk-command').innerHTML=highlightShell(sdkCommand(tab,action.value));
  const warning=tab==='mesh'?"Warning: step 2 copies a lot of CT. 2.0 exports the whole connected piece, so ct-copy downloads the CT around all of it, not one tile. Estimate, not measured: about 50 GB (0.2 GB per 1024 × 1024 area, measured on 1.x, times about 245 such areas), roughly 1.5 hours at the 1.x copy speed, and hours of inference on CPU. Leave about 60 GB of free disk.":null;
  const facts=tab==='mesh'?['ink-sdk renders from local CT, but the whole 9.6 µm level is about 1.3 TB. ct-copy copies only the chunks near this surface, keeping the original indices so its coordinates still match. 2.0 exports do not record the scan’s address in meta.json, so pass it with --source.','2.0 exports one TIFXYZ per connected piece instead of 1024 × 1024 tiles, so the copy and the run cover that whole piece. The 1.x timings for one tile no longer apply and this step has not been re-timed; infer --roi y0,y1,x0,x1 limits inference to part of the surface.','Reader V3 is a good first choice here. ink-sdk 0.1.1 also includes Argus V3, fine-tuned on native scans. Check each model card for its training scrolls before calling a map of this scroll an out-of-sample test.']:tab==='setup'?['The image holds ink-sdk, VILLA and the renderer, with GPU support; it is about 5 GB to download and pinned to a stable release. Without an NVIDIA GPU, add -cpu to the tag and drop --gpus all.','The weights live in a Docker volume, so later terminals reuse them. On the -cpu image, doctor reports CUDA as missing: expected, everything then runs on CPU.']:action.value==='plan'?['Plan comparison lists planned runs and skipped profiles without inference. On this depth stack: 9 compatible models, 10 skipped for scale.','The saved stack has 17 slices at 9.6 µm. --centres 0 puts each model’s depth window at the middle of the stack, so it stays inside; incompatible profiles are reported and skipped.']:['Review runs/ink-comparison/index.html and the run receipts.','Compare the signal with CT and reserved labels; the gallery does not choose the best model for you.'];
  
  root.querySelector('#sdk-facts').replaceChildren(...(warning?[warning]:[]).concat(facts).map(text=>{const e=document.createElement('div');e.className=text===warning?'cli-fact cli-warning':'cli-fact';if(text===warning)e.setAttribute('role','note');e.textContent=text;return e;}));
 }
 tabs.forEach(b=>b.addEventListener('click',()=>{tab=b.dataset.sdkTab;render();}));
 root.querySelector('.cli-tabs').addEventListener('keydown',event=>{const current=tabs.indexOf(document.activeElement);if(current<0||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(current+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;tab=tabs[next].dataset.sdkTab;render();tabs[next].focus();});
 action.addEventListener('change',render);render();
}
