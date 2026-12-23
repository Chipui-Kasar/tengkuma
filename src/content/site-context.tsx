import { createContext, useContext } from "react";
import { DEFAULT_CONTENT, SiteContent } from "./site-content";

const SiteContext = createContext<SiteContent>(DEFAULT_CONTENT);

export const SiteProvider = SiteContext.Provider;
/** Page text, as edited on the admin page. */
export const useSite = () => useContext(SiteContext);
