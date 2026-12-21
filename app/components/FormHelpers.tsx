"use client";

import type { ComponentProps } from "react";

/** Select, das sein Formular bei Änderung sofort absendet. */
export function AutoSubmitSelect(props: ComponentProps<"select">) {
  return (
    <select
      {...props}
      onChange={(e) => {
        props.onChange?.(e);
        e.currentTarget.form?.requestSubmit();
      }}
    />
  );
}

/** Submit-Button mit Sicherheitsabfrage. */
export function ConfirmButton({
  message,
  ...props
}: ComponentProps<"button"> & { message: string }) {
  return (
    <button
      type="submit"
      {...props}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
        else props.onClick?.(e);
      }}
    />
  );
}
