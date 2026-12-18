import { useEffect } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Keeps keyboard focus inside an open dialog and hands it back on close.
//
// While `active`: focus moves to the first control in the dialog, Tab and
// Shift+Tab wrap at its ends instead of escaping to the page behind, and when
// the dialog goes away focus returns to whatever opened it — so a keyboard
// user lands back on the card they came from, not at the top of the page.
// `dialogRef` points at the dialog element itself.
export default function useFocusTrap(dialogRef, active) {
  useEffect(() => {
    if (!active) return undefined;
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    const opener = document.activeElement;
    const visible = () =>
      [...dialog.querySelectorAll(FOCUSABLE)].filter(
        (el) => el.offsetParent !== null || el === document.activeElement
      );

    const first = visible()[0];
    if (first && !dialog.contains(document.activeElement)) first.focus();

    const onKey = (e) => {
      if (e.key !== "Tab") return;
      const items = visible();
      if (!items.length) return;
      const head = items[0];
      const tail = items[items.length - 1];
      const inside = dialog.contains(document.activeElement);
      if (e.shiftKey && (document.activeElement === head || !inside)) {
        e.preventDefault();
        tail.focus();
      } else if (!e.shiftKey && (document.activeElement === tail || !inside)) {
        e.preventDefault();
        head.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (opener && typeof opener.focus === "function" && document.contains(opener)) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [dialogRef, active]);
}
