"use client";

import { useEffect, useState } from "react";

/** Hidden anti-spam fields: a honeypot bots fill in, and a load-time token only real browsers set. */
export function FormGuard() {
  const [t, setT] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setT(String(Date.now() - 1)), 0);
    return () => clearTimeout(id);
  }, []);
  return (
    <>
      <input type="hidden" name="_t" value={t} />
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
        <label htmlFor="company_website">Company website</label>
        <input id="company_website" name="company_website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>
    </>
  );
}
