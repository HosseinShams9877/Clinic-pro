"use client";

import { useId, useState } from "react";
import { normalizedSearch } from "@/core/i18n/numbers";

export function SurgeryTypeSelect({ options, required, disabled, placeholder }: {
  options: readonly string[]; required: boolean; disabled: boolean; placeholder: string;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const [selected, setSelected] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const query = normalizedSearch(selected ? "" : text).replaceAll(" ", "");
  const matches = options.filter((option) => normalizedSearch(option).replaceAll(" ", "").includes(query));
  const expanded = open && !disabled;

  function choose(option: string) {
    setSelected(option);
    setText(option);
    setOpen(false);
    setActive(-1);
  }

  return <div className="panel-surgery-type">
    <label htmlFor={id}>نوع جراحی</label>
    <input id={id} name="typeSearch" role="combobox" type="text" autoComplete="off" value={text}
      required={required} disabled={disabled} placeholder={placeholder}
      aria-expanded={expanded} aria-controls={expanded ? id + "-list" : undefined} aria-autocomplete="list"
      aria-activedescendant={expanded && matches[active] ? id + "-option-" + active : undefined}
      onClick={() => setOpen(true)} onFocus={() => setOpen(true)}
      onBlur={() => { setOpen(false); setActive(-1); }}
      onChange={(event) => {
        setText(event.target.value);
        setSelected("");
        setActive(-1);
        setOpen(true);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          setOpen(true);
          if (!matches.length) return;
          const first = event.key === "ArrowDown" ? 0 : matches.length - 1;
          const delta = event.key === "ArrowDown" ? 1 : -1;
          const next = active < 0 ? first : (active + delta + matches.length) % matches.length;
          setActive(next);
          document.getElementById(id + "-option-" + next)?.scrollIntoView({ block: "nearest" });
        } else if (event.key === "Enter" && expanded && matches[active]) {
          event.preventDefault();
          choose(matches[active]);
        } else if (event.key === "Escape" && expanded) {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          setActive(-1);
        }
      }} />
    <input type="hidden" name="type" value={selected} />
    {expanded && <>
      <ul id={id + "-list"} role="listbox" aria-label="نوع جراحی" className="panel-surgery-options">
        {matches.map((option, index) => <li key={option} id={id + "-option-" + index}
          role="option" aria-selected={option === selected} data-active={index === active}
          onMouseDown={(event) => event.preventDefault()} onClick={() => choose(option)}>{option}</li>)}
      </ul>
      {!matches.length && <p className="office-empty" role="status">نوع جراحی پیدا نشد.</p>}
    </>}
  </div>;
}
