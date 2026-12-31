// Em pt, \u2060 depois do hífen impede que "e-mail" quebre em duas linhas.
export const texts = {
  en: {
    title: "InFlow: a study app for real days",
    placeholder: "name@example.com",
    h1: "Bad days count too.",
    lead: "InFlow is a study app for real days. Track your study time by subject and set a daily goal you can keep.",
    stage: "In the making. Coming to Android first.",
    label: "Your email",
    btn: "Join the waitlist",
    consent:
      "By joining, you agree to get a confirmation now and one email when InFlow launches. You can leave the list anytime.",
    policy: "Privacy Policy",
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
    title: "InFlow: acompanhe seus estudos",
    placeholder: "nome@exemplo.com",
    h1: "Dias ruins também contam.",
    lead: "InFlow é um app de estudos para dias reais. Acompanhe seu tempo por matéria e defina uma meta diária que você consiga manter.",
    stage: "Em desenvolvimento. Chegando primeiro ao Android.",
    label: "Seu e-\u2060mail:",
    btn: "Entrar na lista de espera",
    consent:
      "Ao entrar, você concorda em receber uma confirmação agora e um e-\u2060mail quando o InFlow lançar. Você pode sair quando quiser.",
    policy: "Política de Privacidade",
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
      invalid_email:
        "Confira o e-\u2060mail. Ele deve ser parecido com nome@exemplo.com.",
      offline: "Você está sem internet. Conecte-se e tente de novo.",
      limited: "Foram muitas tentativas. Espere uma hora e tente de novo.",
      unavailable:
        "Sua inscrição não foi concluída. Tente de novo em um minuto.",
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
      "Al unirte, aceptas recibir una confirmación ahora y un correo cuando InFlow se lance. Puedes salir cuando quieras.",
    policy: "Política de privacidad",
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
      limited:
        "Fueron demasiados intentos. Espera una hora e inténtalo de nuevo.",
      unavailable:
        "Tu inscripción no se completó. Inténtalo de nuevo en un minuto.",
    },
  },
};
