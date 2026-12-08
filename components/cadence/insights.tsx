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
    <section className="result-panel" aria-label="Session results">
      <header className="result-head">
        <div className="result-hero">
          <span className="eyebrow">{best ? 'Personal best' : 'Session complete'} · {session.plan.mode === 'focus' ? 'adaptive' : session.plan.mode === 'probe' ? 'unfamiliar words' : session.plan.mode}</span>
          <strong>{Math.round(session.wpm)}<small>wpm</small></strong>
          {diff !== null && <span className={'result-delta ' + (diff >= 0 ? 'up' : 'down')}>{diff >= 0 ? <ArrowUp size={13} /> : <ArrowDown size={13} />}{Math.abs(diff).toFixed(1)} vs your last {previous.length}</span>}
        </div>
        <dl className="result-stats">
          <div><dt>Accuracy</dt><dd>{accuracy.toFixed(1)}<small>%</small></dd></div>
          <div><dt>Rhythm</dt><dd>{a.steady === null ? '—' : Math.round(a.steady * 100)}<small>{a.steady === null ? '' : '%'}</small></dd></div>
          <div><dt>Mistakes</dt><dd>{session.errors}</dd></div>
          <div><dt>Time</dt><dd>{Math.round(session.seconds)}<small>s</small></dd></div>
        </dl>
        <button className="icon-button" aria-label="Close results" onClick={onHide}><X size={16} /></button>
      </header>

      <div className="next-step">
        <p>{step.text}</p>
        <div>
          {step.key && <button className="solid-button" onClick={() => onDrill(step.key!)}>Drill “{step.key}” <ArrowRight size={15} /></button>}
          <button className={step.key ? 'outlined-button' : 'solid-button'} onClick={onNext}>Next lesson <kbd>enter</kbd></button>
        </div>
      </div>

      {a.median !== null && <WordChart words={a.words} avg={session.wpm} />}

      <div className="result-grid">
        <section><h3>Slowest keys</h3><p className="panel-note">Median time to press. Your usual: {a.median ? Math.round(a.median) + ' ms' : '—'}.</p><Bars items={a.keys.slice(0, 5)} max={slowMax} onPick={onDrill} canPick={canDrill} /></section>
        <section><h3>Slowest transitions</h3><p className="panel-note">Letter pairs. ␣ marks a word boundary. Click a pair to drill it.</p><Bars items={a.transitions.slice(0, 5)} max={slowMax} onPick={onDrill} canPick={canDrill} /></section>
        <section>
          <h3>Mix-ups</h3><p className="panel-note">What you pressed instead.</p>
          {a.mixups.length ? <ol className="mix-list">{a.mixups.map((m) => <li key={m.want + m.got}><kbd>{show(m.want)}</kbd><ChevronDown size={13} className="mix-arrow" /><kbd className="wrong">{show(m.got)}</kbd><span>{m.n}×</span></li>)}</ol> : <p className="panel-empty">No mistakes. Clean run.</p>}
        </section>
      </div>

      <footer className="result-foot">
        <span>Timing from {a.timedCount} eligible keystrokes. One session is a clue, not a diagnosis. {session.status === 'saved' ? 'Saved on this device.' : 'In memory · export to keep.'}</span>
        <span><button className="text-button" onClick={onCard}><Download size={13} />Report card</button><button className="text-button" onClick={onShare}><Share2 size={13} />Share</button></span>
      </footer>
    </section>
  );
}

type Sort='date'|'wpm'|'firstAccuracy'|'errors'|'seconds';
export function HistoryTable({sessions,onSelect}:{sessions:Session[];onSelect:(s:Session)=>void}){const [sort,setSort]=useState<Sort>('date'),[ascending,setAscending]=useState(false),[filter,setFilter]=useState('all'),[limit,setLimit]=useState(20);const subset=sessions.filter(s=>filter==='all'||s.plan.mode===filter);const ranked=[...subset].sort((a,b)=>b.wpm-a.wpm);const sorted=[...subset].sort((a,b)=>((a[sort]as number)-(b[sort]as number))*(ascending?1:-1)||b.date-a.date);function order(key:Sort){if(sort===key)setAscending(!ascending);else{setSort(key);setAscending(key==='errors')}}return <><div className="history-best"><span>YOUR TOP SESSIONS</span><div>{ranked.slice(0,3).map((s,i)=><button key={s.id} onClick={()=>onSelect(s)}><span>0{i+1}</span><strong>{Math.round(s.wpm)}<small>wpm</small></strong><span>{s.firstAccuracy.toFixed(1)}% · {s.plan.mode}</span><small>{new Date(s.date).toLocaleDateString()}</small></button>)}</div><small>Different modes have different difficulty. Filter to compare like for like.</small></div><div className="history-toolbar"><div>{['all','focus','probe','sprint','code','free'].map(mode=><button key={mode} className={filter===mode?'active':''} onClick={()=>{setFilter(mode);setLimit(20)}}>{mode==='all'?'All sessions':mode==='free'?'Custom':mode}</button>)}</div><span>{subset.length} sessions</span></div><div className="session-table"><table><thead><tr>{([{key:'date',label:'When'},{key:'wpm',label:'WPM'},{key:'firstAccuracy',label:'Accuracy'},{key:'errors',label:'Mistakes'},{key:'seconds',label:'Time'}] as const).map(c=><th key={c.key} aria-sort={sort===c.key?(ascending?'ascending':'descending'):'none'}><button onClick={()=>order(c.key)}>{c.label}{sort===c.key?(ascending?<ArrowUp size={11}/>:<ArrowDown size={11}/>):<ChevronDown size={11}/>}</button></th>)}<th>Mode</th></tr></thead><tbody>{sorted.slice(0,limit).map(s=><tr key={s.id}><td><button onClick={()=>onSelect(s)}>{new Date(s.date).toLocaleDateString(undefined,{month:'short',day:'numeric'})}<small>{new Date(s.date).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'})}</small></button></td><td>{Math.round(s.wpm)}</td><td>{s.plan.mode==='free'?'—':s.firstAccuracy.toFixed(1)+'%'}</td><td>{s.errors}</td><td>{Math.round(s.seconds)}s</td><td>{s.plan.mode}</td></tr>)}</tbody></table></div>{!subset.length&&<p>No sessions in this mode yet.</p>}{sorted.length>limit&&<button className="text-button" onClick={()=>setLimit(limit+20)}>Show more sessions</button>}</>}
