import { useEffect, useState, type RefObject } from "react";

/**
 * Шапка сворачивается при скролле вниз и возвращается при скролле вверх.
 * Небольшой гистерезис убирает дрожание, у самого верха шапка видна всегда.
 */
export function useHideOnScroll(ref: RefObject<HTMLElement | null>, offset = 72) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let anchor = el.scrollTop;
    let dir = 0;
    const onScroll = () => {
      // iOS «резинка» выдаёт значения за пределами — зажимаем
      const top = Math.max(0, Math.min(el.scrollTop, el.scrollHeight - el.clientHeight));
      if (top <= offset) {
        anchor = top;
        dir = 0;
        setHidden(false);
        return;
      }
      const next = top > anchor ? 1 : -1;
      if (Math.abs(top - anchor) < (next === 1 ? 10 : 6)) return;
      anchor = top;
      if (next !== dir) {
        dir = next;
        setHidden(next === 1);
      }
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [ref, offset]);

  return hidden;
}
