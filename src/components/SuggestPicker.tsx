import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Icon } from './ui';
import { Button, IconButton, Input, Toggle } from '../design-system';

/**
 * Search field with suggestions, "create" when nothing matches, and chip rows
 * (recommended / popular). Single mode = one free-text value (topic);
 * multi mode = a list of picked values (grammar, vocabulary).
 */
type ChipGroup = { label: string; icon?: string; items: string[] };
type Base = {
  id: string;
  label: string;
  placeholder: string;
  catalog: string[];
  chips: ChipGroup[];
  createLabel: (q: string) => string;
  max?: number;
};
type Props =
  | (Base & { mode: 'single'; value: string; onChange: (v: string) => void })
  | (Base & { mode: 'multi'; value: string[]; onChange: (v: string[]) => void });

const norm = (x: string) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

function Highlight({ text, q }: { text: string; q: string }) {
  const i = norm(text).indexOf(norm(q));
  if (!q || i < 0) return <>{text}</>;
  return <>{text.slice(0, i)}<mark>{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}

export default function SuggestPicker(props: Props) {
  const { id, label, placeholder, catalog, chips, createLabel, mode, max = 8 } = props;
  const listId = useId();
  const single = mode === 'single';
  const picked: string[] = single ? (props.value ? [props.value] : []) : props.value;
  const [q, setQ] = useState(single ? (props.value as string) : '');
  const query = q;
  const committed = single ? (props.value as string) : '';
  useEffect(() => { if (single) setQ(committed); }, [single, committed]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const blurTimer = useRef<number | undefined>(undefined);

  const results = useMemo(() => {
    const nq = norm(query);
    const pool = Array.from(new Set([...catalog, ...chips.flatMap((c) => c.items)]));
    if (!nq) return pool.slice(0, max);
    const starts = pool.filter((x) => norm(x).startsWith(nq));
    const contains = pool.filter((x) => !norm(x).startsWith(nq) && norm(x).includes(nq));
    return [...starts, ...contains].slice(0, max);
  }, [query, catalog, chips, max]);
  const exact = results.some((r) => norm(r) === norm(query)) || (!single && picked.some((p) => norm(p) === norm(query)));
  const canCreate = query.trim().length > 0 && !exact;
  const options = [...results.map((r) => ({ kind: 'pick' as const, v: r })), ...(canCreate ? [{ kind: 'create' as const, v: query.trim() }] : [])];

  const choose = (v: string) => {
    if (single) {
      (props.onChange as (v: string) => void)(v);
      setQ(v);
      setOpen(false);
    } else {
      const cur = props.value as string[];
      const has = cur.some((x) => norm(x) === norm(v));
      (props.onChange as (v: string[]) => void)(has ? cur.filter((x) => norm(x) !== norm(v)) : [...cur, v]);
      setQ('');
      setActive(0);
    }
  };
  const toggleChip = (v: string) => {
    if (single) (props.onChange as (v: string) => void)(props.value === v ? '' : v);
    else choose(v);
  };
  const isOn = (v: string) => picked.some((x) => norm(x) === norm(v));

  return (
    <div className="sp">
      {!single && picked.length > 0 && (
        <ul className="sp-picked" aria-label={`Selected ${label.toLowerCase()}`}>
          {picked.map((v) => (
            <li key={v} className="sp-tag">
              {v}
              <IconButton label={`Remove ${v}`} variant="ghost" size="small" icon={<Icon name="x" size={12} />} onClick={() => choose(v)} />
            </li>
          ))}
        </ul>
      )}
      <div className="sp-box">
        <span className="sp-search" aria-hidden="true"><Icon name="search" size={16} /></span>
        <Input
          id={id}
          role="combobox"
          aria-expanded={open && options.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && options[active] ? `${listId}-${active}` : undefined}
          autoComplete="off"
          placeholder={placeholder}
          value={query}
          onFocus={() => { window.clearTimeout(blurTimer.current); setOpen(true); }}
          onBlur={() => { blurTimer.current = window.setTimeout(() => { setOpen(false); if (single) setQ(committed); }, 120); }}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, options.length - 1)); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            else if (e.key === 'Enter') {
              e.preventDefault();
              const o = open ? options[active] : undefined;
              if (o) choose(o.v);
              else if (q.trim()) choose(q.trim());
              else setOpen(false);
            } else if (e.key === 'Escape') setOpen(false);
          }}
          style={{ paddingLeft: 34 }}
        />
        {single && query && (
          <span className="sp-clear"><IconButton label={`Clear ${label.toLowerCase()}`} variant="ghost" size="small" icon={<Icon name="x" size={14} />} onClick={() => { (props.onChange as (v: string) => void)(''); setQ(''); }} /></span>
        )}
        {open && options.length > 0 && (
          <ul className="sp-list" id={listId} role="listbox" aria-label={label}>
            {options.map((o, i) => (
              <li
                key={o.kind + o.v}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                className={'sp-opt' + (i === active ? ' active' : '') + (o.kind === 'create' ? ' create' : '')}
                onMouseDown={(e) => { e.preventDefault(); choose(o.v); }}
                onMouseEnter={() => setActive(i)}
              >
                {o.kind === 'create' ? (
                  <>
                    <span className="grow col" style={{ gap: 0, minWidth: 0 }}>
                      <span className="strong">{results.length ? `Not in the list?` : `No results for “${o.v}”`}</span>
                      <span className="hint">{createLabel(o.v)}</span>
                    </span>
                    <Button variant="primary" size="small" startIcon={<Icon name="plus" />} tabIndex={-1} onMouseDown={(e) => { e.preventDefault(); choose(o.v); }}>Create</Button>
                  </>
                ) : (
                  <><span className="grow"><Highlight text={o.v} q={query} /></span>{isOn(o.v) && <Icon name="check" size={14} />}</>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      {chips.filter((c) => c.items.length).map((c) => (
        <div key={c.label} className="row sp-chips" style={{ gap: 6 }}>
          <span className="hint row" style={{ gap: 4 }}>{c.icon && <Icon name={c.icon} size={13} />}{c.label}:</span>
          {c.items.map((v) => (
            <Toggle key={v} size="small" roundness="round" pressed={isOn(v)} style={{ height: 28 }} onClick={() => toggleChip(v)}>{v}</Toggle>
          ))}
        </div>
      ))}
    </div>
  );
}
