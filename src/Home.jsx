import { MotionButton, Scene } from "./Scene.jsx";
import { Signup } from "./Signup.jsx";
import { texts } from "./texts.js";

/** isStatic: a versão sem JavaScript, que só mostra a página e avisa para ligar o JavaScript. */
export function Home({ lang, isStatic = false }) {
  const t = texts[lang];
  return (
    <>
      <Scene />
      {!isStatic && <MotionButton t={t} />}
      <main className="join">
        <div>
          <h1>{t.h1}</h1>
          <p className="lead">{t.lead}</p>
          <p className="stage">{t.stage}</p>
          <p className="social">
            <a href="https://www.instagram.com/getinflow.app/" rel="noreferrer">
              {t.social}
            </a>
          </p>
        </div>
        <Signup lang={lang} t={t} isStatic={isStatic} />
      </main>
    </>
  );
}
