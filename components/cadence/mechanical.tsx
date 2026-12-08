'use client';
import { memo, type RefObject } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

// w = width in keyboard units (1u). Every row sums to exactly 15u, laid on a 60-column quarter-unit grid.
type Key = { code: string; label: string; w: number; mod?: boolean; sym?: string };
const k = (code: string, label: string, w = 1): Key => ({ code, label, w });
const m = (code: string, label: string, w: number, sym = ''): Key => ({ code, label, w, mod: true, sym });
const letters = (s: string) => s.split('').map((c) => k('Key' + c.toUpperCase(), c.toUpperCase()));

const BASE: Key[][] = [
  [k('Backquote', '`'), ...Array.from({ length: 10 }, (_, i) => k('Digit' + ((i + 1) % 10), String((i + 1) % 10))), k('Minus', '-'), k('Equal', '='), m('Backspace', 'delete', 2, '⌫')],
  [m('Tab', 'tab', 1.5, '⇥'), ...letters('qwertyuiop'), k('BracketLeft', '['), k('BracketRight', ']'), k('Backslash', '\\', 1.5)],
  [m('CapsLock', 'caps', 1.75, '⇪'), ...letters('asdfghjkl'), k('Semicolon', ';'), k('Quote', "'"), m('Enter', 'return', 2.25, '⏎')],
  [m('ShiftLeft', 'shift', 2.25, '⇧'), ...letters('zxcvbnm'), k('Comma', ','), k('Period', '.'), k('Slash', '/'), m('ShiftRight', 'shift', 2.75, '⇧')],
  [m('ControlLeft', 'ctrl', 1.25), m('AltLeft', 'alt', 1.25), m('MetaLeft', '', 1.5), k('Space', '', 7), m('MetaRight', '', 1.5), m('AltRight', 'alt', 1.25), m('ControlRight', 'ctrl', 1.25)],
];

// Standard touch-typing finger per physical key. Codes are physical, so this holds for every layout.
const FINGER: Record<string, string> = {};
const assign = (finger: string, codes: string) => codes.split(' ').forEach((c) => (FINGER[c] = finger));
assign('lp', 'Backquote Digit1 Tab KeyQ CapsLock KeyA ShiftLeft KeyZ ControlLeft');
assign('lr', 'Digit2 KeyW KeyS KeyX');
assign('lm', 'Digit3 KeyE KeyD KeyC');
assign('li', 'Digit4 Digit5 KeyR KeyT KeyF KeyG KeyV KeyB');
assign('ri', 'Digit6 Digit7 KeyY KeyU KeyH KeyJ KeyN KeyM');
assign('rm', 'Digit8 KeyI KeyK Comma');
assign('rr', 'Digit9 KeyO KeyL Period');
assign('rp', 'Digit0 Minus Equal Backspace KeyP BracketLeft BracketRight Backslash Semicolon Quote Enter Slash ShiftRight ControlRight');
assign('th', 'Space AltLeft AltRight MetaLeft MetaRight');
const FINGER_NAME: Record<string, string> = { lp: 'left pinky', lr: 'left ring', lm: 'left middle', li: 'left index', ri: 'right index', rm: 'right middle', rr: 'right ring', rp: 'right pinky', th: 'thumb' };
const HAND = ['lp', 'lr', 'lm', 'li', 'th', 'th', 'ri', 'rm', 'rr', 'rp'];

export const PALETTES = [['cream', 'Cream'], ['midnight', 'Midnight'], ['graphite', 'Graphite'], ['sage', 'Sage'], ['navy', 'Navy'], ['terracotta', 'Terracotta'], ['rose', 'Rose'], ['lavender', 'Lavender'], ['teal', 'Teal'], ['mustard', 'Mustard'], ['cherry', 'Cherry'], ['arctic', 'Arctic']] as const;

const MAP: Record<string, string[]> = { Colemak: ['qwfpgjluy;', 'arstdhneio', 'zxcvbkm'], Dvorak: ["',.pyfgcrl", 'aoeuidhtns', ';qjkxbmwvz'], AZERTY: ['azertyuiop', 'qsdfghjklm', 'wxcvbn'] };

export const Mechanical = memo(function Mechanical({ root, layout, sound, onSound, motion, next, style = 'cream', onStyle }: { root: RefObject<HTMLDivElement | null>; layout: string; sound: boolean; onSound: () => void; motion: boolean; next: string; style?: string; onStyle?: (id: string) => void }) {
  return (
    <section className={'instrument board-' + style + (!motion ? ' static-instrument' : '')} aria-label="Keyboard guide">
      <div className="mechanical" ref={root} aria-hidden="true">
        {BASE.map((row, r) => (
          <div className="mech-row" key={r}>
            {row.map((key, i) => {
              const replacement = MAP[layout]?.[r - 1]?.[i - 1];
              const label = replacement && r >= 1 && r <= 3 && i > 0 ? replacement.toUpperCase() : key.label;
              const letter = key.code === 'Space' ? ' ' : !key.mod && label.length === 1 ? label.toLowerCase() : '';
              const isNext = letter !== '' && letter === next.toLowerCase();
              return (
                <div key={key.code} className={'switch' + (key.mod ? ' mod' : '') + (isNext ? ' next-switch' : '')} data-code={key.code} data-letter={letter} data-finger={FINGER[key.code]} data-finger-name={FINGER_NAME[FINGER[key.code]]} style={{ gridColumn: `span ${key.w * 4}` }}>
                  <span className="cap">
                    <span className="cap-top">
                      {key.sym && <span className="cap-sym">{key.sym}</span>}
                      <span className="cap-label">{label}</span>
                      {(key.code === 'KeyF' || key.code === 'KeyJ') && <i className="homing-bar" />}
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="instrument-caption">
        <span className="hand" aria-hidden="true">{HAND.map((f, i) => <i key={i} data-f={f} />)}</span>
        <span data-next-label />{/* filled by Surface on every frame */}
        <span className="swatches" role="radiogroup" aria-label="Keyboard colour">{PALETTES.map(([id, name]) => <button key={id} role="radio" aria-checked={style === id} aria-label={name + ' keyboard'} title={name} className={'swatch board-' + id} onMouseDown={(e) => e.preventDefault()} onClick={() => onStyle?.(id)}><span /></button>)}</span>
        <span className="caption-meta">{layout}</span>
        <button aria-label={sound ? 'Mute key sound' : 'Enable key sound'} title="Key sound" onClick={onSound}>
          {sound ? <Volume2 size={15} /> : <VolumeX size={15} />}
        </button>
      </div>
    </section>
  );
});
