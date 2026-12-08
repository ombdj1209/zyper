'use client';
import { useMemo, useState } from 'react';
import { Copy, Download } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import type { Session } from '@/lib/cadence/core';
import { analyze, compare } from './insights';

const W = 1200, H = 630;
const MODE: Record<string, string> = { focus: 'Adaptive', probe: 'Unfamiliar words', sprint: '60s sprint', code: 'Code', free: 'Your text' };
const C = { bg: '#15171E', panel: '#1E212B', ink: '#F4F2EC', dim: '#9097A6', rule: '#2C303C', accent: '#F26A21', bar: '#4A5060', good: '#4CC38A' };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** The share card as an SVG string. `fontCss` embeds the webfonts so the PNG export renders identically. */
function cardSvg(s: Session, history: Session[] = [], fontCss = '') {
  const a = analyze(s);
  const c = compare(s, history);
  // Comparison strip: the last 19 like-for-like sessions plus this one (accent dot).
  const runs = c ? [...c.pool.slice(-19).map((p) => p.wpm), s.wpm] : [];
  const rlo = Math.min(...runs), rhi = Math.max(...runs), rs = rhi - rlo || 1;
  const rx = (i: number) => 750 + (i * 380) / Math.max(runs.length - 1, 1), ry = (v: number) => 448 - ((v - rlo) / rs) * 40;
  const spark = runs.length >= 3 ? `<text x="750" y="398" font-family="JetBrains Mono" font-size="15" letter-spacing="1.5" fill="${C.dim}">LAST ${runs.length} SESSIONS</text><polyline points="${runs.map((v, i) => `${rx(i).toFixed(1)},${ry(v).toFixed(1)}`).join(' ')}" fill="none" stroke="${C.bar}" stroke-width="2" stroke-linejoin="round"/><circle cx="${rx(runs.length - 1)}" cy="${ry(s.wpm)}" r="7" fill="${C.accent}" stroke="${C.panel}" stroke-width="3"/>` : '';
  const versus = c ? `<text x="74" y="442" font-family="JetBrains Mono" font-size="19" fill="${C.dim}"><tspan fill="${c.delta >= 0 ? C.good : C.accent}">${c.delta >= 0 ? '▲' : '▼'} ${Math.abs(c.delta).toFixed(1)}</tspan> VS YOUR MEDIAN · BEATS ${Math.round(c.beat * 100)}% OF ${c.pool.length}</text>` : '';
  const accuracy = (s.plan.mode === 'free' ? s.attemptAccuracy : s.firstAccuracy).toFixed(1);
  const rhythm = a.steady === null ? '—' : Math.round(a.steady * 100) + '%';
  const date = new Date(s.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const pair = a.transitions.find((t) => !t.label.includes(' '));
  const words = a.words.slice(0, 48);
  const max = Math.max(s.wpm * 1.5, ...words.map((w) => w.wpm || 0), 1);
  const bw = (W - 140) / Math.max(words.length, 1);
  const bars = words.map((w, i) => { const h = Math.max(6, ((w.wpm ?? s.wpm * 0.3) / max) * 84); return `<rect x="${70 + i * bw + 2}" y="${548 - h}" width="${Math.max(3, bw - 4)}" height="${h}" rx="3" fill="${w.miss ? C.accent : C.bar}"/>`; }).join('');
  const stat = (x: number, y: number, label: string, value: string) => `<text x="${x}" y="${y}" font-family="JetBrains Mono" font-size="17" letter-spacing="1.5" fill="${C.dim}">${label}</text><text x="${x}" y="${y + 50}" font-family="JetBrains Mono" font-weight="600" font-size="44" fill="${C.ink}">${esc(value)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${fontCss ? `<style>${fontCss}</style>` : ''}
<rect width="${W}" height="${H}" fill="${C.bg}"/>
<rect x="24" y="24" width="${W - 48}" height="${H - 48}" rx="28" fill="${C.panel}" stroke="${C.rule}"/>
<text x="70" y="104" font-family="Bricolage Grotesque" font-weight="800" font-stretch="75%" font-size="46" letter-spacing="-1.5" fill="${C.ink}">zyper<tspan fill="${C.accent}">.</tspan></text>
<text x="${W - 70}" y="96" text-anchor="end" font-family="JetBrains Mono" font-size="18" letter-spacing="1.5" fill="${C.dim}">${esc(MODE[s.plan.mode] || s.plan.mode).toUpperCase()} · ${esc(date).toUpperCase()}</text>
<text x="62" y="350" font-family="Bricolage Grotesque" font-weight="800" font-stretch="75%" font-size="230" letter-spacing="-10" fill="${C.ink}">${Math.round(s.wpm)}</text>
<text x="74" y="398" font-family="JetBrains Mono" font-size="24" letter-spacing="3" fill="${C.accent}">WORDS PER MINUTE</text>
<line x1="700" y1="150" x2="700" y2="450" stroke="${C.rule}" stroke-width="2"/>
${stat(750, 170, 'ACCURACY', accuracy + '%')}${stat(960, 170, 'RHYTHM', rhythm)}${stat(750, 280, 'TIME', Math.round(s.seconds) + 's')}${stat(960, 280, 'MISTAKES', String(s.errors))}
${spark}${versus}
${bars}
<line x1="70" y1="550" x2="${W - 70}" y2="550" stroke="${C.rule}" stroke-width="2"/>
<text x="70" y="586" font-family="JetBrains Mono" font-size="17" fill="${C.dim}">${pair ? `SLOWEST PAIR  <tspan fill="${C.ink}">${esc(pair.label)}</tspan>  ${Math.round(pair.median)} MS` : 'SPEED PER WORD'}  ·  <tspan fill="${C.accent}">■</tspan> HAD A MISTAKE</text>
<text x="${W - 70}" y="586" text-anchor="end" font-family="JetBrains Mono" font-size="17" fill="${C.dim}">PRACTISED ON ZYPER</text>
</svg>`;
}

async function embeddedFonts() {
  const face = async (family: string, url: string, extra: string) => {
    const buf = new Uint8Array(await (await fetch(url)).arrayBuffer());
    let bin = ''; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return `@font-face{font-family:'${family}';src:url(data:font/woff2;base64,${btoa(bin)}) format('woff2');${extra}}`;
  };
  return (await face('Bricolage Grotesque', import.meta.env.BASE_URL + 'fonts/bricolage.woff2', 'font-weight:200 800;font-stretch:75% 100%')) + (await face('JetBrains Mono', import.meta.env.BASE_URL + 'fonts/jetbrains-mono.woff2', 'font-weight:100 800'));
}

async function toPng(s: Session, history: Session[]): Promise<Blob> {
  const svg = cardSvg(s, history, await embeddedFonts());
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = W * 2; canvas.height = H * 2; // 2× for crisp sharing on retina screens
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2); ctx.drawImage(img, 0, 0);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png'));
}

export function ReportCard({ session, history = [], open, onClose, onSave }: { session: Session; history?: Session[]; open: boolean; onClose: () => void; onSave: (blob: Blob, name: string) => void }) {
  const preview = useMemo(() => cardSvg(session, history), [session, history]);
  const [status, setStatus] = useState('');
  async function download() {
    setStatus('Preparing…');
    try { onSave(await toPng(session, history), `zyper-${Math.round(session.wpm)}wpm.png`); setStatus('Downloaded.'); } catch { setStatus('Could not create the image in this browser.'); }
  }
  async function copy() {
    setStatus('Copying…');
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': toPng(session, history) })]); setStatus('Copied. Paste it anywhere.'); } catch { setStatus('Copy is blocked here. Use Download instead.'); }
  }
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { onClose(); setStatus(''); } }}>
      <DialogContent className="cadence-modal card-modal">
        <DialogTitle>Your report card</DialogTitle>
        <DialogDescription>A shareable snapshot of this session.</DialogDescription>
        <div className="card-preview" role="img" aria-label={`Report card: ${Math.round(session.wpm)} words per minute`} dangerouslySetInnerHTML={{ __html: preview }} />
        <div className="card-actions">
          <button className="solid-button" onClick={() => void download()}><Download size={15} />Download PNG</button>
          <button className="outlined-button" onClick={() => void copy()}><Copy size={15} />Copy image</button>
          <span role="status">{status}</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
