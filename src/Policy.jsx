import * as en from "./policy/en.jsx";
import * as es from "./policy/es.jsx";
import * as pt from "./policy/pt.jsx";

export const policies = { en, pt, es };

export function Policy({ lang }) {
  return (
    <>
      <div className="strip" aria-hidden="true" />
      <main className="policy">{policies[lang].content}</main>
    </>
  );
}
