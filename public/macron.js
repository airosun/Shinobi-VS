// Potta One (the display font) draws ō/ū/Ō/Ū with the bar jammed against the letter.
// In any text set in Potta One, swap those letters for the plain vowel plus a CSS-drawn macron.
(() => {
  const RE = /[āēīōūĀĒĪŌŪ]/;
  const BASE = { ā: 'a', ē: 'e', ī: 'ı', ō: 'o', ū: 'u', Ā: 'A', Ē: 'E', Ī: 'I', Ō: 'O', Ū: 'U' };
  const isDisplay = el => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const f = getComputedStyle(e).fontFamily; if (f) return /^\s*["']?Potta One/i.test(f); } return false; };
  function fixText(t) {
    const p = t.parentElement;
    if (!p || p.closest('.mac, script, style, textarea, input, option, title') || !RE.test(t.data) || !isDisplay(p)) return;
    const frag = document.createDocumentFragment();
    for (const part of t.data.split(/([āēīōūĀĒĪŌŪ])/)) {
      if (!part) continue;
      if (BASE[part]) { const s = document.createElement('span'); s.className = 'mac' + (part === part.toUpperCase() ? ' up' : ''); s.textContent = BASE[part]; s.setAttribute('aria-label', part); frag.appendChild(s); }
      else frag.appendChild(document.createTextNode(part));
    }
    t.replaceWith(frag);
  }
  function scan(root) {
    if (root.nodeType === 3) return fixText(root);
    if (root.nodeType !== 1) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => RE.test(n.data) ? 1 : 3 });
    const list = []; while (w.nextNode()) list.push(w.currentNode);
    list.forEach(fixText);
  }
  const run = () => { scan(document.body); new MutationObserver(ms => ms.forEach(m => { if (m.type === 'characterData') fixText(m.target); else m.addedNodes.forEach(scan); })).observe(document.body, { childList: true, subtree: true, characterData: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
