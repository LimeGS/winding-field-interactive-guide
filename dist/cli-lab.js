import { highlightShell } from './highlight.js?v=20261130-cmd01';
// The official release image: GPU (CUDA) by default; the same tag with -cpu runs without a GPU.
export const CLI_VERSION = '2.0.1';
export const CLI_IMAGE = `ghcr.io/limegs/winding-field-cli:${CLI_VERSION}`;
const CLI_BASE = `https://github.com/LimeGS/winding-field-cli/blob/v${CLI_VERSION}`;
export const CT_VOLUMES = 's3://vesuvius-challenge-open-data/PHercParis4/volumes';
export const CT_SCAN = '20260411134726-2.400um-0.2m-78keV-masked.zarr/2';
// One line per terminal: run the image as you, in this folder, with the GPU.
export const WF_FUNCTION = `wf() { docker run --rm --init --gpus all --user "$(id -u):$(id -g)" \\\n  -v "$PWD:/outputs" ${CLI_IMAGE} "$@"; }`;

// The central third of PHerc. Paris 4 at its 9.6 µm level (/2), in voxels ZYX.
export const CENTER_ROI = '6316 12632 2724 5448 2724 5448';
// plan and run take the same flags: plan checks the grid and disk and creates nothing.
function buildCommand(subcommand) {
  return [
    `wf ${subcommand} \\`,
    `  --source ${CT_VOLUMES}/${CT_SCAN} \\`,
    '  --voxel-um 9.6 \\',
    `  --roi ${CENTER_ROI} \\`,
    '  --field-spacing-um 307.2 \\',
    '  --bounded-preparation \\',
    '  --until field \\',
    '  --output runs/paris4-center',
  ].join('\n');
}

export function cliCommand({tab='build',action='flatten'}={}) {
  const define = `# Once per terminal: the official winding-field-cli image\n${WF_FUNCTION}\n\n`;
  if(tab==='demo')return `${define}wf doctor\nwf demo --output runs/demo\n\n# Open runs/demo/index.html after the demo finishes.`;
  if(tab==='build')return `${define}# 1. Check the grid and the disk. Creates nothing.\n${buildCommand('plan')}\n\n# 2. Build the field\n${buildCommand('run')}`;
  const mesh = `${define}mkdir -p runs exports\n\nwf prepared mesh \\\n  --config paris4-remote.json \\\n  --output runs/paris4-W-60`;
  if (action === 'mesh') return mesh;
  return `${mesh}\n\nwf export-sheets \\\n  --mesh-bundle runs/paris4-W-60 \\\n  --source ${CT_VOLUMES}/${CT_SCAN} \\\n  --voxel-um 9.6 \\\n  --level 0 \\\n  --pitch-um 9.6 \\\n  --workers 4 \\\n  --output exports/paris4-W-60`;
}

/** A command builder. It executes no commands. */
export function initCliLab() {
  const mount = document.getElementById('cli-lab');
  if (!mount || mount.dataset.cliInitialized) return;
  mount.dataset.cliInitialized = 'true';
  mount.classList.add('command-workbench');
  const state = { tab: 'build', action: 'flatten' };

  mount.innerHTML = `

    <div class="cli-tabs" role="tablist" aria-label="CLI learning workflows">
      <button class="cli-tab" id="cli-tab-build" role="tab" aria-controls="cli-panel" aria-selected="true" data-cli-tab="build">Build a field</button>
      <button class="cli-tab" id="cli-tab-field" role="tab" aria-controls="cli-panel" aria-selected="false" tabindex="-1" data-cli-tab="field">Published field</button>
      <button class="cli-tab" id="cli-tab-demo" role="tab" aria-controls="cli-panel" aria-selected="false" tabindex="-1" data-cli-tab="demo">Synthetic demo</button>
    </div>
    <div class="cli-grid" id="cli-panel" role="tabpanel" aria-labelledby="cli-tab-build">
      <div>
        <h3 class="cli-heading" id="cli-heading"></h3>
        <p class="cli-description" id="cli-description"></p>
        <div class="cli-fields" id="cli-fields"></div>
        <div class="cli-configs" id="cli-configs"><p>Save the mesh config in your working directory, then run the commands.</p><div><a href="./examples/paris4-remote.json" download="paris4-remote.json">Mesh config ↓</a><a href="https://huggingface.co/datasets/LimeGS/winding-field-PHerc.Paris.4-307.2um" target="_blank" rel="noopener noreferrer">View field ↗</a></div></div>
        <div class="cli-facts" id="cli-facts"></div>
      </div>
      <div>
        <div class="cli-console terminal">
          <div class="cli-bar"><span class="cli-dot"></span><span class="cli-dot"></span><span class="cli-dot"></span><span>~/paris4</span><span class="cli-label">Command builder</span></div>
          <pre class="cli-command" tabindex="0" aria-label="Generated CLI commands"><code id="cli-command"></code></pre>
          <div class="cli-actions">
            <a class="cli-btn cli-btn-primary" id="cli-instructions" href="${CLI_BASE}/README.md" target="_blank" rel="noopener noreferrer">See full instructions on GitHub <span aria-hidden="true">&nbsp;↗</span></a>
          </div>
        </div>
      </div>
    </div>`;

  const $ = (selector) => mount.querySelector(selector);
  const selectMarkup = (key, label, items, wide = false, help = '') => `<label class="cli-field ${wide ? 'cli-field-wide' : ''}">${label}<select data-cli-setting="${key}" aria-label="${label}" ${help ? `aria-describedby="cli-${key}-help"` : ''}>${items.map(([value, title]) => `<option value="${value}" ${state[key] === value ? 'selected' : ''}>${title}</option>`).join('')}</select>${help ? `<small id="cli-${key}-help">${help}</small>` : ''}</label>`;

  function updateCommand() {
    $('#cli-command').innerHTML = highlightShell(cliCommand(state));
  }

  function render() {
    mount.querySelectorAll('[data-cli-tab]').forEach(button => {
      const selected = button.dataset.cliTab === state.tab;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
    });
    $('#cli-panel').setAttribute('aria-labelledby', `cli-tab-${state.tab}`);
    const facts = [];
    let fields = '';
    if (state.tab === 'build') {
      $('#cli-heading').textContent = 'Your own field. The central third of a scroll.';
      $('#cli-description').textContent = 'PHerc. Paris 4 (Scroll 1), public CT at 9.6 µm. Two commands with the same settings: plan checks the grid and the disk without creating anything, run builds the field. Nothing is downloaded beforehand; the CT streams from the open-data bucket.';
      facts.push('The region: the central third of the scan on each axis, in voxels of the 9.6 µm level (Z Y X ranges). --voxel-um 9.6 is required: the scan does not record its units.', 'run prepares the observations (the Lasagna and Qual V2 models on the CT, then fibres), solves the field and stops there (--until field). The model weights, about 0.5 GB, download on the first run.', '--bounded-preparation runs the models window by window and keeps only coarse maps on the field grid, within a fixed disk allowance (12 GiB by default). Without it, the run keeps dense 9.6 µm maps of the whole region: several terabytes here.', 'The field grid is 199 × 87 × 87 points, about 304 to 306 µm apart: in this mode 307.2 µm is a maximum, and the grid is adjusted to span the region exactly.', 'Not measured yet: how long run takes, its GPU memory and its peak disk. The 12 GiB that plan reports is that allowance, not a measurement; the CT it reads (about 63 GB) streams and is not counted.', 'The result is the field in runs/paris4-center, with its receipt in FIELD.json. If the run stops, wf resume runs/paris4-center continues it with the same settings.');
    } else if (state.tab === 'demo') {
      $('#cli-heading').textContent = 'Your first experiment. No ancient data required.';
      $('#cli-description').textContent = 'Start with the repository’s own synthetic CT demo. It creates curved layers, runs the workflow and gives you a local gallery to inspect.';
      facts.push('doctor checks the installed environment.', 'demo uses generated curved layers, not an ancient manuscript.', 'The gallery links 3D meshes, flat charts and their correspondence.');
    } else {
      $('#cli-heading').textContent = 'An existing field. A surface to unfold.';
      $('#cli-description').textContent = 'PHerc. Paris 4 (Scroll 1). Geometry and ink use one CT resolution throughout: 9.6 µm. Stream the published field, extract the W = −60 candidate surface, then flatten the mesh and sample the CT.';
      fields += selectMarkup('action', 'Action', [['flatten', 'Extract mesh & flatten'], ['mesh', 'Extract mesh only']], true);
      facts.push('The field streams from Hugging Face; no field fitting or model inference.', 'One scale: 9.6 µm. The scan is a multiscale pyramid (2.4, 4.8, 9.6 µm…); the path ending in /2 is its 9.6 µm level, and --level 0 means use it as given. ink-sdk uses the same level.', 'The field’s 307.2 µm grid (32 × 9.6 µm) is a solver setting, not a second CT scale. It is coarse: mesh coordinates are in µm, but their detail is limited by that grid.', 'The export uses the CLI’s default sheet route: each connected piece of the surface becomes one map, seeded by LSCM and relaxed by SLIM (Flatboi, bundled in the image; Linux x86-64). --pitch-um 9.6 samples the flat image at the CT scale; --workers 4 prepares pieces in parallel without changing the result. --flattening-solver, --scope and --flattening-method select older, experimental routes.', 'The 1.x timings no longer apply: 2.0 flattens with a different route and has not been re-timed on this surface. If the export stops, rerun the same command with --resume; changed settings need a new output folder. A level that reaches its 12-hour limit pauses with exit code 4; add --resume --extra-surface-seconds N to give it N more seconds.', 'Every export writes each connected piece as TIFXYZ (x, y and z images plus meta.json) in the CT voxel frame, the format ink-sdk reads, under exports/paris4-W-60/level-0000/component-*/tifxyz. Version 2.0 always does this; the --export-tifxyz flag from 1.x is gone.', 'To run both steps in one command, add --then-flatten exports/paris4-W-60 --flatten-cli-config FILE to prepared mesh, with the export settings in FILE by flag name (source, voxel_um, level, pitch_um). The flattening still runs as its own step, with its own receipts, and only once the mesh is ready.');
    }
    $('#cli-fields').innerHTML = fields;
    $('#cli-fields').hidden = !fields;
    $('#cli-configs').hidden = state.tab !== 'field';
    $('#cli-instructions').href = `${CLI_BASE}/${state.tab === 'field' ? 'docs/FLATTENING.md' : 'README.md'}`;
    $('#cli-facts').hidden = !facts.length;
    $('#cli-facts').replaceChildren(...facts.map(fact => {
      const element = document.createElement('div');
      element.className = 'cli-fact';
      element.textContent = fact;
      return element;
    }));
    updateCommand();
  }

  mount.addEventListener('click', event => {
    const tab = event.target.closest('[data-cli-tab]');
    if (!tab) return;
    state.tab = tab.dataset.cliTab;
    render();
  });
  $('.cli-tabs').addEventListener('keydown', event => {
    const tabs = [...mount.querySelectorAll('[data-cli-tab]')];
    const current = tabs.indexOf(document.activeElement);
    if (current < 0 || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (current + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    state.tab = tabs[next].dataset.cliTab;
    render();
    tabs[next].focus();
  });
  $('#cli-fields').addEventListener('input', event => {
    const key = event.target.dataset.cliSetting;
    if (!key || !(key in state)) return;
    state[key] = event.target.value;
    updateCommand();
  });

  $('#cli-instructions').addEventListener('click',()=>window.dispatchEvent(new CustomEvent('lab-progress',{detail:'cli'})));
  render();
}
