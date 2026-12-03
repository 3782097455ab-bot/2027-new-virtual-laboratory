
import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { MessageCircle } from 'lucide-react';

type Point = { x: number; y: number };
type Preference = { position: Point | null; hidden: boolean };
type Drag = { pointer: number; start: Point; origin: Point; moved: boolean };

const storageKey = 'circure-assistant-launcher-v1';
const padding = 8;

function readPreference(): Preference {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (data && typeof data === 'object') {
      const point = data.position;
      const position = point && Number.isFinite(point.x) && Number.isFinite(point.y)
        ? { x: point.x, y: point.y } : null;
      return { position, hidden: data.hidden === true };
    }
  } catch { /* The launcher still works without browser storage. */ }
  return { position: null, hidden: false };
}

function fit(point: Point, width: number, height: number): Point {
  return {
    x: Math.max(padding, Math.min(point.x, window.innerWidth - width - padding)),
    y: Math.max(padding, Math.min(point.y, window.innerHeight - height - padding)),
  };
}

export function FloatingLauncher({ buttonRef, avatar, language, onOpen }: {
  buttonRef: RefObject<HTMLButtonElement | null>;
  avatar: string;
  language: 'en' | 'zh';
  onOpen: () => void;
}) {
  const [preference, setPreference] = useState(readPreference);
  const [preview, setPreview] = useState<Point | null>(null);
  const [menu, setMenu] = useState<Point | null>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const zh = language === 'zh';

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(preference)); } catch { /* Session fallback. */ }
  }, [preference]);

  useEffect(() => {
    function onResize() {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      setPreference(current => {
        if (!current.position) return current;
        const next = fit(current.position, rect.width, rect.height);
        return next.x === current.position.x && next.y === current.position.y
          ? current : { ...current, position: next };
      });
      setMenu(null);
    }
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [buttonRef, preference.hidden]);

  useEffect(() => {
    if (restoreFocus.current && !preference.hidden) {
      restoreFocus.current = false;
      buttonRef.current?.focus({ preventScroll: true });
    }
  }, [buttonRef, preference.hidden]);

  useEffect(() => {
    if (!menu) return;
    menuRef.current?.focus({ preventScroll: true });
    function dismiss(event: globalThis.PointerEvent) {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) setMenu(null);
    }
    document.addEventListener('pointerdown', dismiss, true);
    return () => document.removeEventListener('pointerdown', dismiss, true);
  }, [menu]);

  function startDrag(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    const rect = event.currentTarget.getBoundingClientRect();
    suppressClick.current = false;
    drag.current = {
      pointer: event.pointerId,
      start: { x: event.clientX, y: event.clientY },
      origin: { x: rect.left, y: rect.top },
      moved: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function dragPosition(event: PointerEvent<HTMLButtonElement>, pointer: Drag): Point {
    return fit({
      x: pointer.origin.x + event.clientX - pointer.start.x,
      y: pointer.origin.y + event.clientY - pointer.start.y,
    }, event.currentTarget.offsetWidth, event.currentTarget.offsetHeight);
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const pointer = drag.current;
    if (!pointer || pointer.pointer !== event.pointerId) return;
    if (!pointer.moved && Math.hypot(event.clientX - pointer.start.x, event.clientY - pointer.start.y) < 6) return;
    pointer.moved = true;
    setPreview(dragPosition(event, pointer));
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>) {
    const pointer = drag.current;
    if (!pointer || pointer.pointer !== event.pointerId) return;
    if (pointer.moved) {
      suppressClick.current = true;
      setPreference({ position: dragPosition(event, pointer), hidden: false });
    }
    drag.current = null;
    setPreview(null);
  }

  function cancelDrag() {
    drag.current = null;
    setPreview(null);
  }

  if (preference.hidden) return <button type="button" className="huan-restore" onClick={() => {
    restoreFocus.current = true;
    setPreference({ ...preference, hidden: false });
  }}>{zh ? '显示环环' : 'Show Huanhuan'}</button>;

  const position = preview ?? preference.position;
  return <>
    <button
      ref={buttonRef}
      type="button"
      className="huan-launcher"
      style={position ? { left: position.x, top: position.y, right: 'auto', bottom: 'auto' } : undefined}
      aria-label={zh ? '打开环环学习助手' : 'Open Huanhuan learning assistant'}
      aria-haspopup="menu"
      aria-expanded={menu !== null}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={cancelDrag}
      onLostPointerCapture={cancelDrag}
      onClick={event => {
        if (event.detail > 0 && suppressClick.current) { suppressClick.current = false; return; }
        setMenu(null);
        onOpen();
      }}
      onContextMenu={event => {
        event.preventDefault();
        const rect = event.currentTarget.getBoundingClientRect();
        setMenu(fit({ x: event.clientX || rect.left, y: event.clientY || rect.top }, 165, 44));
      }}
    >
      <span className="huan-launcher-hint">{zh ? '有问题，问环环' : 'Ask Huanhuan'}</span>
      <img src={avatar} alt="" draggable={false} />
      <span className="huan-launcher-bubble"><MessageCircle size={17} /></span>
    </button>
    {menu && <div role="menu" className="huan-launcher-menu" style={{ left: menu.x, top: menu.y }}>
      <button ref={menuRef} role="menuitem" type="button" onKeyDown={event => {
        if (event.key === 'Escape') { setMenu(null); buttonRef.current?.focus(); }
      }} onClick={() => {
        setMenu(null);
        setPreference({ ...preference, hidden: true });
      }}>{zh ? '隐藏环环图标' : 'Hide Huanhuan'}</button>
    </div>}
  </>;
}
