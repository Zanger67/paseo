import { useCallback, useEffect, useState } from "react";

/** A form model that follows what the host holds until it is closed. */
interface SheetForm<Host> {
  applyHost(host: Host): void;
  close(): void;
}

/**
 * A new form for each opening of a sheet that stays mounted while closed, for its exit animation.
 * `opening` keys the fields that hold their own text.
 */
export function useSheetForm<Host, Form extends SheetForm<Host>>(
  open: (host: Host) => Form,
  host: Host,
) {
  const [current, setCurrent] = useState(() => ({ opening: 0, form: open(host) }));
  const { opening, form } = current;
  useEffect(() => {
    form.applyHost(host);
  }, [form, host]);
  /** Ends this opening and starts the next one. */
  const reopen = useCallback(() => {
    form.close();
    setCurrent({ opening: opening + 1, form: open(host) });
  }, [form, host, open, opening]);
  return { opening, form, reopen };
}
