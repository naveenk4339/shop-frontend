// Splits `text` around the first case-insensitive match of `query`, so the
// match can be shown in bold. Returns plain strings: React escapes them, so a
// product name can never inject HTML (no dangerouslySetInnerHTML needed).
export function splitMatch(text, query) {
  const q = query.trim().toLowerCase();
  const at = q ? text.toLowerCase().indexOf(q) : -1;
  if (at === -1) return { before: text, match: '', after: '' };
  return { before: text.slice(0, at), match: text.slice(at, at + q.length), after: text.slice(at + q.length) };
}

// Arrow-key movement through a list of `count` suggestions. -1 means "nothing
// highlighted" (focus stays on the typed text); it wraps at both ends, like
// most search boxes: Down from the last item goes back to -1, Up from -1 goes to the last.
export function moveHighlight(index, step, count) {
  if (count === 0) return -1;
  const slots = count + 1; // the items plus the "nothing highlighted" slot
  return ((((index + 1 + step) % slots) + slots) % slots) - 1;
}
