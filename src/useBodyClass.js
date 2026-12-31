import { useLayoutEffect } from "react";

/** O CSS muda a cena por classes no body, que fica fora do React. */
export function useBodyClass(name, isOn) {
  useLayoutEffect(() => {
    document.body.classList.toggle(name, isOn);
  }, [name, isOn]);
}
