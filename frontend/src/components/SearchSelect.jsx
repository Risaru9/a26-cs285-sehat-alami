import { useId, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';

export default function SearchSelect({ label, options, value, onChange, disabled = false, required = false, emptyLabel = 'Belum ditentukan', placeholder = 'Cari pilihan…' }) {
  const id = useId();
  const input = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const selected = options.find(option => String(option.value) === String(value));
  const visible = [
    ...(!required ? [{ value: '', label: emptyLabel }] : []),
    ...options,
  ].filter(option => (option.label + ' ' + (option.search || '')).toLowerCase().includes(query.trim().toLowerCase()));
  const current = Math.min(active, visible.length - 1);

  const show = () => {
    if (disabled) return;
    setQuery('');
    setActive(0);
    setOpen(true);
  };
  const choose = option => {
    onChange(String(option.value));
    setOpen(false);
    setQuery('');
  };
  const handleKey = event => {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) return show();
      const next = Math.max(0, Math.min(visible.length - 1, current + (event.key === 'ArrowDown' ? 1 : -1)));
      setActive(next);
      document.getElementById(id + '-option-' + next)?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter' && open) {
      event.preventDefault();
      if (visible[current]) choose(visible[current]);
    }
  };
  return <div className="live-field live-search-select" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <label htmlFor={id}>{label}</label>
    <div className="live-search-select-control">
      <Search size={16} aria-hidden="true"/>
      <input ref={input} id={id} role="combobox" aria-autocomplete="list" aria-expanded={open}
        aria-controls={id + '-list'} aria-activedescendant={open && current >= 0 ? id + '-option-' + current : undefined}
        aria-required={required} autoComplete="off" disabled={disabled} value={open ? query : selected?.label || ''}
        placeholder={open ? placeholder : required ? 'Pilih ' + label.toLowerCase() : emptyLabel}
        onFocus={show} onClick={() => { if (!open) show(); }}
        onChange={event => { setQuery(event.target.value); setActive(0); setOpen(true); }} onKeyDown={handleKey}/>
      <button type="button" aria-label={'Buka pilihan ' + label.toLowerCase()} disabled={disabled}
        onMouseDown={event => event.preventDefault()} onClick={() => { if (open) setOpen(false); else { input.current?.focus(); show(); } }}>
        <ChevronDown size={16} aria-hidden="true"/>
      </button>
    </div>
    {open && <ul className="live-search-options" id={id + '-list'} role="listbox" aria-label={label}>
      {visible.map((option, index) => <li role="option" aria-selected={String(option.value) === String(value)}
        id={id + '-option-' + index} key={option.value} className={index === current ? 'active' : ''}
        onMouseDown={event => event.preventDefault()} onClick={() => choose(option)}>
        <span>{option.label}</span>{option.detail && <small>{option.detail}</small>}
      </li>)}
      {!visible.length && <li className="live-search-empty" role="presentation">Tidak ada hasil yang sesuai.</li>}
    </ul>}
  </div>;
}
