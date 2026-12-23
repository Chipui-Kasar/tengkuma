import { useEffect } from "react";

const QUESTION = "You have changes that aren't saved. Leave without saving?";
let hasUnsaved = false;

export const canLeave = () => !hasUnsaved || window.confirm(QUESTION);

/** Warns before changes are lost by closing the tab or switching section. */
export const useUnsaved = (isDirty: boolean) => {
  useEffect(() => {
    hasUnsaved = isDirty;
    if (!isDirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => {
      hasUnsaved = false;
      window.removeEventListener("beforeunload", warn);
    };
  }, [isDirty]);
};
