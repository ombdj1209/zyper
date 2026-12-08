'use client';
import { useMemo, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, ChevronDown, Download, Share2, X } from 'lucide-react';
import { quantile, type Session } from '@/lib/cadence/core';

const show = (c: string) => (c === ' ' ? '␣' : c === '\n' ? '↵' : c);
type Stat = { label: string; median: number; n: number };

// Everything here is derived from eligible physical keystrokes only (no paste, no auto-repeat, no IME).
export function analyze(session: Session) {
  const timed = session.observations.filter((o) => o.correct && o.latency !== null && !o.quality.length);
  const lat = timed.map((o) => o.latency!);
  const median = quantile(lat, 0.5);

  const group = (keyOf: (o: (typeof timed)[number]) => string | null, min: number): Stat[] => {
    const m = new Map<string, number[]>();
    for (const o of timed) { const key = keyOf(o); if (key) m.set(key, [...(m.get(key) || []), o.latency!]); }
    return [...m].filter(([, v]) => v.length >= min).map(([label, v]) => ({ label, median: quantile(v, 0.5)!, n: v.length })).sort((a, b) => b.median - a.median);
  };
  const keys = group((o) => (/^[a-z]$/i.test(o.target) ? o.target.toLowerCase() : null), 3);
  const transitions = group((o) => (o.context.length >= 2 ? o.context.slice(-2) : null), 2);

  // Mix-ups: what was typed when a specific key was expected.
  const expectedAt = new Map(session.observations.map((o) => [o.position, o.target]));
  const mix = new Map<string, number>();
  for (const t of session.trace) {
    if (t.kind !== 'attempt' || t.accepted || t.position === undefined || !t.key) continue;
    const want = expectedAt.get(t.position);
    if (want) mix.set(want + '\u0000' + t.key, (mix.get(want + '\u0000' + t.key) || 0) + 1);
  }
  const mixups = [...mix].map(([k, n]) => { const [want, got] = k.split('\u0000'); return { want, got, n }; }).sort((a, b) => b.n - a.n).slice(0, 4);

  // Per-word speed: split the passage on spaces, time each word from its keystroke intervals.
  const words: { word: string; wpm: number | null; miss: boolean }[] = [];
  let cur: typeof session.observations = [];
  const flush = () => {
    if (!cur.length) return;
    // a typo doesn't erase the word's speed: time it from its correctly typed, eligible keystrokes (≥ 2 needed)
    const timed = cur.filter((o) => o.correct && o.latency !== null && !o.quality.length);
    const ms = timed.reduce((a, o) => a + o.latency!, 0);
    words.push({ word: cur.map((o) => o.target).join(''), wpm: timed.length >= 2 && ms > 0 ? timed.length / 5 / (ms / 60000) : null, miss: cur.some((o) => !o.correct) });
    cur = [];
  };
  for (const o of [...session.observations].sort((a, b) => a.position - b.position)) { if (o.target === ' ' || o.target === '\n') flush(); else cur.push(o); }
  flush();

  const steady = median ? lat.filter((v) => Math.abs(v - median) <= median * 0.5).length / lat.length : null;
  return { median, keys, transitions, mixups, words, steady, timedCount: lat.length };
}

function nextStep(a: ReturnType<typeof analyze>, canDrill: (k: string) => boolean) {
  const mistake = a.mixups.find((m) => /^[a-z]$/i.test(m.want) && canDrill(m.want.toLowerCase()));
  if (mistake) return { key: mistake.want.toLowerCase(), text: `You hit “${show(mistake.got)}” when the line wanted “${show(mistake.want)}” ${mistake.n}×. A short drill on ${mistake.want.toUpperCase()} builds the right reach before speed.` };
  // Skilled typing is chunked: fluent letter pairs matter more than isolated keys (Yamaguchi & Logan).
  const pair = a.transitions.find((t) => !t.label.includes(' ') && canDrill(t.label) && a.median && t.median > a.median * 1.4);
  if (pair && a.median) return { key: pair.label, text: `The “${pair.label}” transition takes ${Math.round(pair.median)} ms, ${Math.round((pair.median / a.median - 1) * 100)}% above your usual keystroke. Drill words built around that pair until it moves as one motion.` };
  const slow = a.keys.find((k) => canDrill(k.label) && a.median && k.median > a.median * 1.35);
  if (slow && a.median) return { key: slow.label, text: `${slow.label.toUpperCase()} takes ${Math.round(slow.median)} ms, ${Math.round((slow.median / a.median - 1) * 100)}% slower than your usual keystroke. Drill it in varied words.` };
  const edge = a.transitions.find((t) => t.label.includes(' '));
  if (edge && a.median && edge.median > a.median * 1.5) return { key: null, text: 'Word starts are your slowest moment. Read one word ahead while you finish the current one.' };
  return { key: null, text: 'No single key stands out. Try unfamiliar words next to check this speed holds on words you have not practised.' };
}

function Bars({ items, max, unit = 'ms', onPick, canPick }: { items: Stat[]; max: number; unit?: string; onPick?: (k: string) => void; canPick?: (k: string) => boolean }) {
  if (!items.length) return <p className="panel-empty">Needs a few more keystrokes.</p>;
  return (
    <ol className="bar-list">
      {items.map((s) => (
        <li key={s.label} className={onPick && canPick?.(s.label) ? 'pickable' : undefined} onClick={onPick && canPick?.(s.label) ? () => onPick(s.label) : undefined} title={onPick && canPick?.(s.label) ? `Drill “${s.label}”` : undefined}>
          <span className="bar-key">{s.label.split('').map(show).join('')}</span>
          <span className="bar-track"><i style={{ transform: `scaleX(${Math.min(1, s.median / max)})` }} /></span>
          <span className="bar-value">{Math.round(s.median)}<small>{unit}</small></span>
        </li>
      ))}
    </ol>
  );
}

function WordChart({ words, avg }: { words: ReturnType<typeof analyze>['words']; avg: number }) {
  const shown = words.slice(0, 60);
  const max = Math.max(avg * 1.6, ...shown.map((w) => w.wpm || 0));
  const timed = shown.filter((w) => w.wpm !== null);
  const slowest = new Set([...timed].sort((a, b) => a.wpm! - b.wpm!).slice(0, 3).map((w) => w));
  return (
    <figure className="word-chart">
      <div className="word-bars" role="img" aria-label={`Speed per word. Slowest: ${[...slowest].map((w) => w.word).join(', ')}`}>
        <span className="word-avg" style={{ bottom: `${(avg / max) * 100}%` }}><b>{Math.round(avg)} avg</b></span>
        {shown.map((w, i) => (
          <span key={i} className={'word-bar' + (w.miss ? ' miss' : '') + (w.wpm === null ? ' untimed' : '')} style={{ height: `${Math.max(4, ((w.wpm ?? avg * 0.3) / max) * 100)}%` }} title={`${w.word}: ${w.wpm ? Math.round(w.wpm) + ' wpm' : 'not timed'}${w.miss ? ' · had a mistake' : ''}`}>
            {slowest.has(w) && <em>{w.word}</em>}
          </span>
        ))}
      </div>
      <figcaption><span><i className="key-dot" />word speed</span><span><i className="key-dot miss" />had a mistake</span><span>slowest words labelled</span></figcaption>
    </figure>
  );
}

// ── History comparison ─────────────────────────────────────────────
const accuracyOf = (s: Session) => (s.plan.mode === 'free' ? s.attemptAccuracy : s.firstAccuracy);
const mid = (xs: number[]) => { const v = [...xs].sort((a, b) => a - b); const h = v.length >> 1; return v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2; };
const MODE_NAME: Record<string, string> = { focus: 'adaptive', probe: 'unfamiliar', sprint: 'sprint', code: 'code', free: 'your text' };

/** Same mode, layout and scoring version: the only fair comparison. `pool` excludes the session itself, oldest first. */
export function compare(session: Session, history: Session[]) {
  const pool = history.filter((s) => s.id !== session.id && s.plan.mode === session.plan.mode && s.plan.layout === session.plan.layout && s.scoringVersion === session.scoringVersion).sort((a, b) => a.date - b.date);
  if (!pool.length) return null;
  const wpms = pool.map((s) => s.wpm);
  return {
    pool,
    median: mid(wpms),
    delta: session.wpm - mid(wpms),
    /** Share of earlier sessions this one beat. */
    beat: pool.filter((s) => s.wpm < session.wpm).length / pool.length,
  };
}

type Point = { id: string; date: number; y: number; note: string };
const day = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const clock = (t: number) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

/** One measure over time: sessions as dots, a rolling 5-session median as the line. One y-axis, always. */
export function TrendChart({ points, label, unit, decimals = 0, currentId, max = Infinity }: { points: Point[]; label: string; unit: string; decimals?: number; currentId?: string; max?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 640, H = 180, L = 40, R = 14, T = 14, B = 26;
  const n = points.length;
  const ys = points.map((p) => p.y);
  const spread = Math.max(...ys) - Math.min(...ys);
  const lo = Math.max(0, Math.floor(Math.min(...ys) - (spread * 0.15 || 5)));
  const hi = Math.min(max, Math.ceil(Math.max(...ys) + (spread * 0.15 || 5)));
  const x = (i: number) => L + (n < 2 ? (W - L - R) / 2 : (i * (W - L - R)) / (n - 1));
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo || 1)) * (H - T - B);
  const trend = points.map((_, i) => mid(ys.slice(Math.max(0, i - 4), i + 1)));
  const path = trend.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const ticks = [lo, (lo + hi) / 2, hi];
  const fmt = (v: number) => v.toFixed(decimals);
  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    setHover(n < 2 ? 0 : Math.max(0, Math.min(n - 1, Math.round(((px - L) / (W - L - R)) * (n - 1)))));
  };
  const first = trend[0], last = trend[n - 1];
  const sameDay = day(points[0].date) === day(points[n - 1].date);
  const when = (t: number) => (sameDay ? clock(t) : day(t));
  const h = hover === null ? null : points[hover];
  return (
    <figure className="trend-chart">
      <figcaption className="trend-head">
        <b>{label}</b>
        <span className="trend-legend"><span><i className="lg-dot" />session</span><span><i className="lg-line" />5-session trend</span></span>
      </figcaption>
      <div className="trend-plot">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}: ${n} sessions, trend from ${fmt(first)} to ${fmt(last)} ${unit}.`} onPointerMove={pick} onPointerLeave={() => setHover(null)}>
          {ticks.map((t) => <g key={t}><line className="grid" x1={L} x2={W - R} y1={y(t)} y2={y(t)} /><text className="tick" x={L - 8} y={y(t) + 4} textAnchor="end">{fmt(t)}</text></g>)}
          <text className="tick" x={L} y={H - 8}>{when(points[0].date)}</text>
          <text className="tick" x={W - R} y={H - 8} textAnchor="end">{when(points[n - 1].date)}</text>
          {h && <line className="crosshair" x1={x(hover!)} x2={x(hover!)} y1={T} y2={H - B} />}
          {points.map((p, i) => <circle key={p.id} className={'pt' + (p.id === currentId ? ' current' : '')} cx={x(i)} cy={y(p.y)} r={p.id === currentId ? 6 : i === hover ? 5 : 3.5} />)}
          <path className="trend" d={path} />
          <text className="end-label" x={x(n - 1) - 4} y={y(last) - 10} textAnchor="end">{fmt(last)}</text>
        </svg>
        {h && <div className="trend-tip" style={{ left: `${(x(hover!) / W) * 100}%`, top: `${(y(h.y) / H) * 100}%` }}><b>{fmt(h.y)} {unit}</b><span>{day(h.date)} {clock(h.date)} · {h.note}</span><span>trend {fmt(trend[hover!])}</span></div>}
      </div>
    </figure>
  );
}

/** Where one value sits in your range: track = min…max, tick = median, dot = this session. */
function Bullet({ label, value, values, unit, decimals = 0, lowerIsBetter = false }: { label: string; value: number; values: number[]; unit: string; decimals?: number; lowerIsBetter?: boolean }) {
  const all = [...values, value];
  const lo = Math.min(...all), hi = Math.max(...all), span = hi - lo || 1;
  const m = mid(values);
  const pos = (v: number) => `${((v - lo) / span) * 100}%`;
  const better = lowerIsBetter ? values.filter((v) => v >= value).length : values.filter((v) => v <= value).length;
  const share = Math.round((better / values.length) * 100);
  const d = value - m, good = lowerIsBetter ? d <= 0 : d >= 0;
  return (
    <div className="bullet">
      <div className="bullet-top"><span>{label}</span><b>{value.toFixed(decimals)}<small>{unit}</small></b><span className={'bullet-delta ' + (good ? 'up' : 'down')}>{d >= 0 ? '+' : '−'}{Math.abs(d).toFixed(decimals)} vs median</span></div>
      <div className="bullet-track" title={`Range ${lo.toFixed(decimals)}–${hi.toFixed(decimals)}, median ${m.toFixed(decimals)}`}>
        <i className="bullet-median" style={{ left: pos(m) }} />
        <i className="bullet-dot" style={{ left: pos(value) }} />
      </div>
      <div className="bullet-scale"><span>{lo.toFixed(decimals)}</span><span>{lowerIsBetter ? 'as few as or fewer than' : 'matches or beats'} {share}%</span><span>{hi.toFixed(decimals)}</span></div>
    </div>
  );
}

function HistoryCompare({ session, history }: { session: Session; history: Session[] }) {
  const c = compare(session, history);
  if (!c || c.pool.length < 2) return <div className="tile span-12 compare-empty"><h3>Against your history</h3><p className="panel-note">Complete a few more {MODE_NAME[session.plan.mode]} sessions to see how this one compares.</p></div>;
  const recent = [...c.pool.slice(-29), session];
  return (
    <>
      <div className="tile span-7">
        <div className="tile-head"><h3>Against your history</h3><span>last {recent.length - 1} {MODE_NAME[session.plan.mode]} · {session.plan.layout}</span></div>
        <TrendChart label="Speed (wpm)" unit="wpm" currentId={session.id} points={recent.map((s) => ({ id: s.id, date: s.date, y: s.wpm, note: s.id === session.id ? 'this session' : `${accuracyOf(s).toFixed(1)}% accuracy` }))} />
      </div>
      <div className="tile span-5 bullets">
        <div className="tile-head"><h3>Where this run sits</h3><span>dot = now · tick = median</span></div>
        <Bullet label="Speed" unit="wpm" value={session.wpm} values={c.pool.map((s) => s.wpm)} />
        <Bullet label="Accuracy" unit="%" decimals={1} value={accuracyOf(session)} values={c.pool.map(accuracyOf)} />
        <Bullet label="Mistakes" unit="" value={session.errors} values={c.pool.map((s) => s.errors)} lowerIsBetter />
      </div>
    </>
  );
}

const hm = (sec: number) => (sec >= 3600 ? `${Math.floor(sec / 3600)}h ${Math.round((sec % 3600) / 60)}m` : `${Math.round(sec / 60)}m`);

const MEDAL = ['gold', 'silver', 'bronze'];
const PLACE = ['1st', '2nd', '3rd'];
function Medal({ rank }: { rank: number }) {
  return (
    <svg className={'medal ' + MEDAL[rank]} width="46" height="54" viewBox="0 0 34 40" aria-hidden="true">
      <path d="M9 0h6l4 12h-6zM25 0h-6l-4 12h6z" className="ribbon" />
      <circle cx="17" cy="25" r="13" className="disc" />
      <circle cx="17" cy="25" r="9" className="inner" />
      <text x="17" y="29.5" textAnchor="middle">{rank + 1}</text>
    </svg>
  );
}

/** Top three as a podium of keycaps: 2nd · 1st · 3rd. */
function Podium({ top, onSelect }: { top: Session[]; onSelect: (s: Session) => void }) {
  return (
    <div className="tile span-7 podium-tile">
      <div className="tile-head"><h3>Your podium</h3><span>fastest sessions</span></div>
      <div className="podium">
        {[1, 0, 2].map((r) => {
          const s = top[r];
          return (
            <div key={r} className={'step step-' + (r + 1) + (s ? '' : ' vacant')} style={{ '--i': [1, 0, 2].indexOf(r) } as React.CSSProperties}>
              {s ? (
                <button className="step-card" onClick={() => onSelect(s)} aria-label={`${PLACE[r]} place: ${Math.round(s.wpm)} wpm`}>
                  {r === 0 && <span className="sparkles" aria-hidden="true"><i>✦</i><i>✦</i><i>✦</i></span>}
                  <Medal rank={r} />
                  <strong>{Math.round(s.wpm)}<small>wpm</small></strong>
                  <span>{accuracyOf(s).toFixed(1)}% · {MODE_NAME[s.plan.mode]}</span>
                  <small>{day(s.date)}</small>
                </button>
              ) : <span className="step-card ghost">Your next<br />great run</span>}
              <span className="block"><b>{r + 1}</b><em>{PLACE[r]}</em></span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function JournalStats({ sessions }: { sessions: Session[] }) {
  const chrono = [...sessions].sort((a, b) => a.date - b.date);
  const recent = chrono.slice(-10).map((s) => s.wpm), before = chrono.slice(-20, -10).map((s) => s.wpm);
  const change = before.length >= 3 ? mid(recent) - mid(before) : null;
  const best = chrono.reduce((a, b) => (b.wpm > a.wpm ? b : a));
  return (
    <dl className="span-5 overview-stats">
      <div className="tile"><dt>Recent speed</dt><dd>{Math.round(mid(recent))}<small>wpm</small></dd><span className={change === null ? '' : change >= 0 ? 'up' : 'down'}>{change === null ? 'median of last 10' : `${change >= 0 ? '▲' : '▼'} ${Math.abs(change).toFixed(1)} vs 10 before`}</span></div>
      <div className="tile"><dt>Best</dt><dd>{Math.round(best.wpm)}<small>wpm</small></dd><span>{day(best.date)}</span></div>
      <div className="tile"><dt>Accuracy</dt><dd>{mid(chrono.slice(-10).map(accuracyOf)).toFixed(1)}<small>%</small></dd><span>median of last 10</span></div>
      <div className="tile"><dt>Practice</dt><dd>{hm(chrono.reduce((t, s) => t + s.seconds, 0))}</dd><span>{chrono.length} sessions</span></div>
    </dl>
  );
}

export function ResultPanel({ session, history, onNext, onDrill, canDrill, onHide, onShare, onCard }: { session: Session; history: Session[]; onNext: () => void; onDrill: (key: string) => void; canDrill: (key: string) => boolean; onHide: () => void; onShare: () => void; onCard: () => void }) {
  const a = useMemo(() => analyze(session), [session]);
  const comparable = history.filter((s) => s.id !== session.id && s.plan.mode === session.plan.mode && s.plan.layout === session.plan.layout && s.scoringVersion === session.scoringVersion);
  const previous = comparable.slice(0, 5);
  const baseline = previous.length ? previous.reduce((x, s) => x + s.wpm, 0) / previous.length : null;
  const diff = baseline === null ? null : session.wpm - baseline;
  const best = comparable.length > 0 && session.wpm > Math.max(...comparable.map((s) => s.wpm));
  const step = nextStep(a, canDrill);
  const accuracy = session.plan.mode === 'free' ? session.attemptAccuracy : session.firstAccuracy;
  const slowMax = Math.max(1, ...a.keys.slice(0, 5).map((k) => k.median), ...a.transitions.slice(0, 5).map((k) => k.median));

  return (
    <section className="result-panel bento" aria-label="Session results">
      <div className="span-12 result-bar">
        <span className="eyebrow">{best ? '★ Personal best' : 'Session complete'} · {MODE_NAME[session.plan.mode]}</span>
        <button className="icon-button" aria-label="Close results" onClick={onHide}><X size={16} /></button>
      </div>

      <div className={'tile span-4 hero-tile' + (best ? ' is-best' : '')}>
        <span className="tile-kicker">Speed</span>
        <strong>{Math.round(session.wpm)}<small>wpm</small></strong>
        {diff !== null ? <span className={'result-delta ' + (diff >= 0 ? 'up' : 'down')}>{diff >= 0 ? <ArrowUp size={13} /> : <ArrowDown size={13} />}{Math.abs(diff).toFixed(1)} vs your last {previous.length}</span> : <span className="result-delta">Your first {MODE_NAME[session.plan.mode]} session</span>}
      </div>

      <div className="tile span-8 next-step">
        <span className="tile-kicker">Do this next</span>
        <p>{step.text}</p>
        <div>
          {step.key && <button className="solid-button" onClick={() => onDrill(step.key!)}>Drill “{step.key}” <ArrowRight size={15} /></button>}
          <button className={step.key ? 'outlined-button' : 'solid-button'} onClick={onNext}>Next lesson <kbd>enter</kbd></button>
        </div>
      </div>

      <dl className="span-8 result-stats">
        <div className="tile"><dt>Accuracy</dt><dd>{accuracy.toFixed(1)}<small>%</small></dd></div>
        <div className="tile"><dt>Rhythm</dt><dd>{a.steady === null ? '—' : Math.round(a.steady * 100)}<small>{a.steady === null ? '' : '%'}</small></dd></div>
        <div className="tile"><dt>Mistakes</dt><dd>{session.errors}</dd></div>
        <div className="tile"><dt>Time</dt><dd>{Math.round(session.seconds)}<small>s</small></dd></div>
      </dl>

      {a.median !== null && <div className="tile span-12"><div className="tile-head"><h3>Speed per word</h3><span>this session</span></div><WordChart words={a.words} avg={session.wpm} /></div>}

      <HistoryCompare session={session} history={history} />

      <div className="tile span-4"><h3>Slowest keys</h3><p className="panel-note">Median time to press. Your usual: {a.median ? Math.round(a.median) + ' ms' : '—'}.</p><Bars items={a.keys.slice(0, 5)} max={slowMax} onPick={onDrill} canPick={canDrill} /></div>
      <div className="tile span-4"><h3>Slowest transitions</h3><p className="panel-note">Letter pairs. ␣ marks a word boundary. Click to drill.</p><Bars items={a.transitions.slice(0, 5)} max={slowMax} onPick={onDrill} canPick={canDrill} /></div>
      <div className="tile span-4">
        <h3>Mix-ups</h3><p className="panel-note">What you pressed instead.</p>
        {a.mixups.length ? <ol className="mix-list">{a.mixups.map((m) => <li key={m.want + m.got}><kbd>{show(m.want)}</kbd><ChevronDown size={13} className="mix-arrow" /><kbd className="wrong">{show(m.got)}</kbd><span>{m.n}×</span></li>)}</ol> : <p className="panel-empty">No mistakes. Clean run.</p>}
      </div>

      <footer className="span-12 result-foot">
        <span>Timing from {a.timedCount} eligible keystrokes. One session is a clue, not a diagnosis. {session.status === 'saved' ? 'Saved on this device.' : 'In memory · export to keep.'}</span>
        <span><button className="text-button" onClick={onCard}><Download size={13} />Report card</button><button className="text-button" onClick={onShare}><Share2 size={13} />Share</button></span>
      </footer>
    </section>
  );
}

type Sort='date'|'wpm'|'firstAccuracy'|'errors'|'seconds';
export function HistoryTable({sessions,onSelect}:{sessions:Session[];onSelect:(s:Session)=>void}){const [sort,setSort]=useState<Sort>('date'),[ascending,setAscending]=useState(false),[filter,setFilter]=useState('all');const subset=sessions.filter(s=>filter==='all'||s.plan.mode===filter);const ranked=[...subset].sort((a,b)=>b.wpm-a.wpm);const sorted=[...subset].sort((a,b)=>((a[sort]as number)-(b[sort]as number))*(ascending?1:-1)||b.date-a.date);function order(key:Sort){if(sort===key)setAscending(!ascending);else{setSort(key);setAscending(key==='errors')}}return <><div className="history-toolbar"><div>{['all','focus','probe','sprint','code','free'].map(mode=><button key={mode} className={filter===mode?'active':''} onClick={()=>{setFilter(mode)}}>{mode==='all'?'All sessions':MODE_NAME[mode]}</button>)}</div><span>{subset.length} sessions · compare like for like</span></div>
{subset.length?<div className="bento journal-bento"><Podium top={ranked.slice(0,3)} onSelect={onSelect}/><JournalStats sessions={subset}/>{subset.length>=2&&<><div className="tile span-6"><TrendChart label="Speed (wpm)" unit="wpm" points={[...subset].sort((a,b)=>a.date-b.date).slice(-60).map(s=>({id:s.id,date:s.date,y:s.wpm,note:MODE_NAME[s.plan.mode]+' · '+Math.round(s.seconds)+'s'}))}/></div><div className="tile span-6"><TrendChart label="Accuracy (%)" unit="%" decimals={1} max={100} points={[...subset].sort((a,b)=>a.date-b.date).slice(-60).map(s=>({id:s.id,date:s.date,y:accuracyOf(s),note:MODE_NAME[s.plan.mode]+' · '+Math.round(s.seconds)+'s'}))}/></div></>}
<div className="tile span-12 table-tile"><div className="tile-head"><h3>All sessions</h3><span>{sorted.length} · scroll for older · click to open</span></div><div className="session-table" tabIndex={0} aria-label="All sessions, scrollable"><table><thead><tr>{([{key:'date',label:'When'},{key:'wpm',label:'WPM'},{key:'firstAccuracy',label:'Accuracy'},{key:'errors',label:'Mistakes'},{key:'seconds',label:'Time'}] as const).map(c=><th key={c.key} aria-sort={sort===c.key?(ascending?'ascending':'descending'):'none'}><button onClick={()=>order(c.key)}>{c.label}{sort===c.key?(ascending?<ArrowUp size={11}/>:<ArrowDown size={11}/>):<ChevronDown size={11}/>}</button></th>)}<th>Mode</th></tr></thead><tbody>{sorted.map(s=><tr key={s.id}><td><button onClick={()=>onSelect(s)}>{day(s.date)}<small>{clock(s.date)}</small></button></td><td>{Math.round(s.wpm)}</td><td>{s.plan.mode==='free'?'—':s.firstAccuracy.toFixed(1)+'%'}</td><td>{s.errors}</td><td>{Math.round(s.seconds)}s</td><td>{MODE_NAME[s.plan.mode]}</td></tr>)}</tbody></table></div></div></div>:<p className="panel-empty">No sessions in this mode yet.</p>}</>}
