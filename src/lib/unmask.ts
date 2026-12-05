// Décodage navigateur des valeurs produites par mask() (src/lib/mask.ts).
export function unmask(b64: string): string {
  const raw = atob(b64);
  const out = new Uint8Array(raw.length - 8);
  for (let i = 0; i < out.length; i++) out[i] = raw.charCodeAt(8 + i) ^ raw.charCodeAt(i % 8);
  return new TextDecoder().decode(out);
}

export function unmaskAll(): void {
  document.querySelectorAll<HTMLElement>('[data-p]').forEach(el => {
    try {
      const v = unmask(el.dataset.p!);
      if (el instanceof HTMLAnchorElement) el.href = 'mailto:' + v;
      el.textContent = v;
      el.removeAttribute('data-p');
    } catch { /* garde le texte de repli */ }
  });
}
