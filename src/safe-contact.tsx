"use client";
// The React link. It gets only the scrambled contact, so in a server component
// tree (Next.js App Router) the plain address never reaches the browser:
// <Email>, <Phone> and <Sms> scramble it on the server and pass this component
// the result. It renders the same markup as render(): the decoy on the server
// and for hydration, the real contact drawn over it once it is on screen, and
// a plain link once a person reaches for it. React owns every change to the
// link, so hydration and re-renders stay consistent.

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type AnchorHTMLAttributes, type ReactNode, type SyntheticEvent } from "react";
import { flushSync } from "react-dom";
import { decode, decoy, hiddenAttributes, type InPageHref } from "./contact.js";
import { drawOver } from "./dom.js";

// Before the first paint in the browser; a no-op on the server, without the warning.
const useOnScreen = typeof window === "undefined" ? useEffect : useLayoutEffect;

export interface SafeContactProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  /** The scrambled contact: `encode(mailto("…"))`, or `npx safe-contact <address> --data`. */
  data: string;
  /** Text to show instead of the address, e.g. "Email us". */
  children?: ReactNode;
  /** What screen readers hear before the link is revealed. */
  hint?: string;
  /** Where the link points before the reveal, such as "#email-note". Defaults to "#". */
  placeholderHref?: InPageHref;
}

function chain<E extends SyntheticEvent>(theirs: ((event: E) => void) | undefined, ours: () => void) {
  return (event: E) => {
    theirs?.(event);
    ours();
  };
}

export function SafeContact({ data, children, hint, placeholderHref, onPointerEnter, onPointerDown, onFocus, onClick, ...rest }: SafeContactProps) {
  const [shown, setShown] = useState(false);
  const fake = useRef<HTMLSpanElement>(null);
  const contact = useMemo(() => decode(data), [data]);
  // Every render: the decoy comes and goes with `children` and `data`. Drawing twice does nothing.
  useOnScreen(() => {
    if (fake.current && contact) drawOver(fake.current, contact.text);
  });
  if (!contact) throw new TypeError(`safe-contact: <SafeContact data> is not a value from encode(): ${JSON.stringify(data)}`);
  const show = () => setShown(true);
  return (
    <a {...rest}
      {...(shown ? { href: contact.href } : hiddenAttributes(contact, "", { hint, labelled: children != null, placeholderHref }))}
      onPointerEnter={chain(onPointerEnter, show)}
      onPointerDown={chain(onPointerDown, show)}
      onFocus={chain(onFocus, show)}
      // A click with nothing before it (a screen reader, a script): reveal now,
      // before the browser reads the href to follow.
      onClick={chain(onClick, () => shown || flushSync(show))}>
      {children ?? (shown ? contact.text
        : <span key={data} ref={fake} aria-hidden="true">{decoy(contact)}</span>)}
    </a>
  );
}
