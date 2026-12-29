// Em pt, \u2060 depois do hífen impede que "e-mail" quebre em duas linhas.
const textos = {
  en: {
    title: "InFlow: a study app for real days",
    placeholder: "name@example.com",
    h1: "Bad days count too.",
    lead: "InFlow is a study app for real days. Track your study time by subject and set a daily goal you can keep.",
    stage: "In the making. Coming to Android first.",
    label: "Your email",
    btn: "Join the waitlist",
    consent:
      'By joining, you agree to get a confirmation now and one email when InFlow launches. You can leave the list anytime. <a href="/privacy">Privacy Policy</a>.',
    social: "@getinflow.app on Instagram",
    sending: "Joining…",
    pause: "Pause animation",
    resume: "Resume animation",
    feedback: {
      joined: {
        title: "You’re on the list.",
        text: (email) =>
          `A confirmation is on its way to ${email}. If you don’t see it, check your spam folder.`,
      },
      joined_without_email: {
        title: "You’re on the list.",
        text: (email) =>
          `${email} is saved, but no confirmation email was sent. You’ll still get an email when InFlow launches.`,
      },
      already_joined: {
        title: "You’re already on the list.",
        text: () =>
          "Nothing else to do. You’ll get an email when InFlow launches.",
      },
    },
    errors: {
      empty: "Enter your email to join.",
      invalid_email: "Check the email. It should look like name@example.com.",
      offline: "No internet connection. Connect and try again.",
      limited: "Too many tries. Wait an hour and try again.",
      unavailable: "Sign-up didn’t go through. Try again in a minute.",
    },
  },
  pt: {
    title: "InFlow: Monitoração dos estudos",
    placeholder: "nome@exemplo.com",
    h1: "Dias ruins também contam.",
    lead: "InFlow é um app de estudos para dias reais. Acompanhe seu tempo por matéria e defina uma meta diária que você consiga manter.",
    stage: "Em desenvolvimento. Chegando primeiro ao Android.",
    label: "Seu e-\u2060mail:",
    btn: "Entrar na lista de espera",
    consent:
      'Ao entrar, você concorda em receber uma confirmação agora e um e-\u2060mail quando o InFlow lançar. Você pode sair quando quiser. <a href="/privacy">Política de Privacidade</a>.',
    social: "@getinflow.app no Instagram",
    sending: "Entrando…",
    pause: "Pausar animação",
    resume: "Retomar animação",
    feedback: {
      joined: {
        title: "Você está na lista.",
        text: (email) =>
          `Mandamos uma confirmação para ${email}. Se ela não aparecer, dê uma olhada no spam.`,
      },
      joined_without_email: {
        title: "Você está na lista.",
        text: (email) =>
          `Guardamos ${email}, mas o e-\u2060mail de confirmação não saiu. Tudo bem: você continua na lista e vai receber um e-\u2060mail quando o InFlow lançar.`,
      },
      already_joined: {
        title: "Este e-\u2060mail já está cadastrado.",
        text: (email) =>
          `O endereço ${email} já consta na lista de espera do InFlow, portanto não é necessário realizar um novo cadastro. Você receberá um aviso nesse endereço quando o InFlow for lançado.`,
      },
    },
    errors: {
      empty: "Digite seu e-\u2060mail para entrar.",
      invalid_email: "Confira o e-\u2060mail. Ele deve ser parecido com nome@exemplo.com.",
      offline: "Você está sem internet. Conecte-se e tente de novo.",
      limited: "Foram muitas tentativas. Espere uma hora e tente de novo.",
      unavailable: "Sua inscrição não foi concluída. Tente de novo em um minuto.",
    },
  },
  es: {
    title: "InFlow: una app de estudio para días reales",
    placeholder: "nombre@ejemplo.com",
    h1: "Los días malos también cuentan.",
    lead: "InFlow es una app de estudio para días reales. Registra tu tiempo por materia y fija una meta diaria que puedas sostener.",
    stage: "En desarrollo. Primero en Android.",
    label: "Tu correo",
    btn: "Unirme a la lista de espera",
    consent:
      'Al unirte, aceptas recibir una confirmación ahora y un correo cuando InFlow se lance. Puedes salir cuando quieras. <a href="/privacy">Política de privacidad</a>.',
    social: "@getinflow.app en Instagram",
    sending: "Enviando…",
    pause: "Pausar la animación",
    resume: "Reanudar la animación",
    feedback: {
      joined: {
        title: "Ya estás en la lista.",
        text: (email) =>
          `Te enviamos una confirmación a ${email}. Si no la ves, revisa la carpeta de spam.`,
      },
      joined_without_email: {
        title: "Ya estás en la lista.",
        text: (email) =>
          `Guardamos ${email}, pero el correo de confirmación no salió. No pasa nada: sigues en la lista y te escribiremos cuando InFlow se lance.`,
      },
      already_joined: {
        title: "Ya estás en la lista.",
        text: () =>
          "No tienes que hacer nada más. Te escribiremos cuando InFlow se lance.",
      },
    },
    errors: {
      empty: "Escribe tu correo para unirte.",
      invalid_email: "Revisa el correo. Debe parecerse a nombre@ejemplo.com.",
      offline: "No tienes conexión a internet. Conéctate e inténtalo de nuevo.",
      limited: "Fueron demasiados intentos. Espera una hora e inténtalo de nuevo.",
      unavailable: "Tu inscripción no se completó. Inténtalo de nuevo en un minuto.",
    },
  },
};

// Idioma sem tradução fica todo em inglês, inclusive o lang da página e o do e-mail.
const browserLang = (navigator.language || "en").split("-")[0].toLowerCase();
const lang = Object.hasOwn(textos, browserLang) ? browserLang : "en";
const t = textos[lang];

document.documentElement.lang = lang;
document.title = t.title;
document.querySelector("h1").textContent = t.h1;
document.querySelector(".lead").textContent = t.lead;
document.querySelector(".stage").textContent = t.stage;
document.querySelector(".social a").textContent = t.social;
document.querySelector('label[for="email"]').textContent = t.label;
document.querySelector("#email").placeholder = t.placeholder;
document.querySelector("button.btn").textContent = t.btn;
document.querySelector("#consent").innerHTML = t.consent;

const motion = document.querySelector(".motion");
motion.setAttribute("aria-label", t.pause);
motion.hidden = false;
motion.addEventListener("click", () => {
  const isPaused = document.body.classList.toggle("paused");
  motion.setAttribute("aria-label", isPaused ? t.resume : t.pause);
});

// Maior que a soma das esperas do servidor: 8 s do banco e 8 s do e-mail.
const TIMEOUT = 20000;
const HAS_DOMAIN = /@[^@]+\.[^@.]+$/;

const form = document.querySelector("form");
const input = form.elements.email;
const button = form.querySelector("button");
const error = document.getElementById("error");
const done = document.getElementById("done");
let isSending = false;

function showError(code) {
  const isEmailProblem = ["empty", "invalid_email"].includes(code);
  error.textContent = t.errors[code] ?? "";
  if (isEmailProblem) {
    input.setAttribute("aria-invalid", "true");
    input.focus();
  } else {
    input.removeAttribute("aria-invalid");
  }
}

function setSending(value) {
  isSending = value;
  input.readOnly = value;
  button.setAttribute("aria-disabled", String(value));
  button.textContent = value ? t.sending : t.btn;
}

/** Troca o formulário pelo resultado e leva o foco até ele. */
function showDone({ title, text }, email) {
  done.querySelector("h2").textContent = title;
  done.querySelector("p").textContent = text(email);
  form.hidden = true;
  done.hidden = false;
  document.body.classList.add("joined");
  done.focus();
}

function findProblem() {
  if (!input.value.trim()) return "empty";
  if (!input.validity.valid || !HAS_DOMAIN.test(input.value.trim()))
    return "invalid_email";
  return navigator.onLine ? null : "offline";
}

/** O servidor confere tudo de novo: esta página pode ser contornada. */
async function join(email) {
  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, lang }),
      signal: AbortSignal.timeout(TIMEOUT),
    });
    return (await response.json()).status;
  } catch {
    return navigator.onLine ? "unavailable" : "offline";
  }
}

form.noValidate = true;
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (isSending) return;
  const problem = findProblem();
  showError(problem);
  if (problem) return;

  setSending(true);
  const email = input.value.trim();
  const status = await join(email);
  setSending(false);
  if (t.feedback[status]) showDone(t.feedback[status], email);
  else showError(t.errors[status] ? status : "unavailable");
});
input.addEventListener("input", () => showError(null));
input.addEventListener("focus", () => document.body.classList.add("typing"));
input.addEventListener("blur", () => document.body.classList.remove("typing"));
