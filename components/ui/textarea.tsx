"use client";

import * as React from "react";

const TEXTAREA_BASE_CLASSES =
  "w-full rounded-xl border border-border bg-card px-3 py-2 text-sm shadow-sm outline-none transition focus:border-ring focus:ring-4 focus:ring-ring/20";

export type TextareaProps = React.ComponentPropsWithoutRef<"textarea"> & {
  /** Agrandit automatiquement la zone à la hauteur du contenu saisi. */
  autoGrow?: boolean;
};

function syncAutoGrowHeight(el: HTMLTextAreaElement) {
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    {
      className = "",
      rows = 18,
      autoGrow = false,
      onChange,
      value,
      defaultValue,
      style,
      ...props
    },
    ref
  ) {
    const innerRef = React.useRef<HTMLTextAreaElement | null>(null);

    const setRefs = React.useCallback(
      (node: HTMLTextAreaElement | null) => {
        innerRef.current = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref]
    );

    React.useLayoutEffect(() => {
      if (!autoGrow || !innerRef.current) return;
      syncAutoGrowHeight(innerRef.current);
    }, [autoGrow, value, defaultValue]);

    const classes = [
      TEXTAREA_BASE_CLASSES,
      autoGrow
        ? "min-h-[6rem] resize-none overflow-hidden"
        : "min-h-[22.5rem] resize-y",
      className
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <textarea
        {...props}
        ref={setRefs}
        rows={autoGrow ? Math.min(rows, 4) : rows}
        value={value}
        defaultValue={defaultValue}
        className={classes}
        style={style}
        onChange={(event) => {
          if (autoGrow) {
            syncAutoGrowHeight(event.currentTarget);
          }
          onChange?.(event);
        }}
      />
    );
  }
);
