import { useLayoutEffect, useRef, useState } from "react";

import { findProblem, joinWaitlist } from "./joinWaitlist.js";
import { useBodyClass } from "./useBodyClass.js";

const EMAIL_PROBLEMS = ["empty", "invalid_email"];

/** O formulário e, depois do envio, o resultado no lugar dele. */
export function Signup({ lang, t, isStatic }) {
  const input = useRef(null);
  const done = useRef(null);
  // Trava na hora: o estado só muda na próxima renderização, e dois envios seguidos passariam.
  const isLocked = useRef(false);
  const [isSending, setIsSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [problem, setProblem] = useState(null);
  const [result, setResult] = useState(null);
  useBodyClass("typing", isTyping);
  useBodyClass("joined", result !== null);

  useLayoutEffect(() => {
    if (result) done.current.focus();
  }, [result]);

  function showProblem(code) {
    setProblem(code);
    if (EMAIL_PROBLEMS.includes(code)) input.current.focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isLocked.current) return;
    const found = findProblem(input.current);
    showProblem(found);
    if (found) return;

    isLocked.current = true;
    setIsSending(true);
    const email = input.current.value.trim();
    const status = await joinWaitlist(email, lang);
    isLocked.current = false;
    setIsSending(false);
    if (Object.hasOwn(t.feedback, status)) setResult({ status, email });
    else showProblem(Object.hasOwn(t.errors, status) ? status : "unavailable");
  }

  const feedback = result && t.feedback[result.status];
  return (
    <>
      <form
        method="post"
        action="/api/waitlist"
        noValidate={!isStatic}
        onSubmit={handleSubmit}
        hidden={result !== null}
      >
        <label htmlFor="email">{t.label}</label>
        <input
          ref={input}
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          required
          placeholder={t.placeholder}
          aria-describedby="error"
          aria-invalid={EMAIL_PROBLEMS.includes(problem) || undefined}
          readOnly={isSending}
          onInput={() => setProblem(null)}
          onFocus={() => setIsTyping(true)}
          onBlur={() => setIsTyping(false)}
        />
        <p className="error" id="error" role="alert">
          {t.errors[problem]}
        </p>
        <button
          className="btn"
          type="submit"
          aria-describedby="consent"
          aria-disabled={isSending}
        >
          {isSending ? t.sending : t.btn}
        </button>
        <p className="consent" id="consent">
          {t.consent} <a href="/privacy">{t.policy}</a>.
        </p>
        {isStatic && <p className="error">Turn on JavaScript to join.</p>}
      </form>
      <section
        ref={done}
        className="done"
        id="done"
        role="status"
        tabIndex={-1}
        hidden={result === null}
      >
        <h2>{feedback?.title}</h2>
        <p>{feedback?.text(result.email)}</p>
      </section>
    </>
  );
}
