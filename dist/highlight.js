// Shell syntax colouring for the command blocks. The page keeps the plain command text
// (what a reader copies); this only wraps its words in <span class="tok-…"> elements,
// so the block's textContent is exactly the command.

const escape = text => text.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const span = (kind, text) => `<span class="tok-${kind}">${escape(text)}</span>`;
// Tools whose next plain words are subcommands (wf prepared mesh, ink ct-copy).
const TOOLS = new Set(['wf', 'ink']);
const WORD = /(\s+)|("(?:[^"\\]|\\.)*"?|'[^']*'?)|(\\$)|(\S+)/g;

function line(text, continued) {
  const comment = text.match(/^(\s*)(#.*)$/);
  if (comment) return escape(comment[1]) + span('comment', comment[2]);
  let out = '';
  let first = !continued;
  let sub = false;
  for (const [, space, quoted, cont, word] of text.matchAll(WORD)) {
    if (space) { out += space; continue; }
    if (cont) { out += span('cont', cont); continue; }
    if (quoted) { out += span('str', quoted); first = false; sub = false; continue; }
    if (first) {
      first = false;
      sub = TOOLS.has(word);
      out += span('cmd', word);
      continue;
    }
    if (sub && /^[a-z][a-z-]*$/.test(word)) { out += span('sub', word); continue; }
    sub = false;
    if (word.startsWith('--')) out += span('flag', word);
    else if (/^-?\d+(?:\.\d+)?$/.test(word)) out += span('num', word);
    // A long path may wrap after a slash (<wbr> adds no text).
    else if (/[/:]/.test(word)) out += `<span class="tok-path">${escape(word).replace(/\//g, '/<wbr>')}</span>`;
    else out += escape(word);
  }
  return out;
}

/** HTML for a shell command: comments, commands, subcommands, flags, numbers and paths.
 * Each line is its own <span class="ln">, so a line too long for the box wraps with a
 * hanging indent; the newlines stay in the text. */
export function highlightShell(command) {
  let continued = false;
  const lines = command.split('\n');
  return lines.map((text, i) => {
    const html = line(text, continued);
    continued = /\\$/.test(text);
    return `<span class="ln">${html}${i < lines.length - 1 ? '\n' : ''}</span>`;
  }).join('');
}
