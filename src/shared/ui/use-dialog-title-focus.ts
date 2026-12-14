import { useRef } from 'react';

/** Начальный фокус панелей с подробностями и возврат на открывшую их кнопку вне DialogTrigger. */
export function useDialogTitleFocus() {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  return {
    titleProps: { ref: titleRef, tabIndex: -1, className: 'outline-none' },
    focusProps: {
      onOpenAutoFocus: (event: Event) => {
        const active = document.activeElement;
        opener.current = active instanceof HTMLElement && active !== document.body ? active : null;
        if (!titleRef.current) return;
        event.preventDefault();
        titleRef.current.focus({ preventScroll: true });
      },
      onCloseAutoFocus: (event: Event) => {
        const target = opener.current;
        opener.current = null;
        if (!target?.isConnected) return;
        event.preventDefault();
        target.focus({ preventScroll: true });
      },
    },
  };
}
