const FEEDBACK = {
  joined: {
    title: 'You’re on the list.',
    text: (email) =>
      `A confirmation is on its way to ${email}. If you don’t see it, check your spam folder.`,
  },
  joined_without_email: {
    title: 'You’re on the list.',
    text: (email) =>
      `${email} is saved, but no confirmation email was sent. You’ll still get an email when InFlow launches.`,
  },
  already_joined: {
    title: 'You’re already on the list.',
    text: () => 'Nothing else to do. You’ll get an email when InFlow launches.',
  },
};
const ERRORS = {
  empty: 'Enter your email to join.',
  invalid_email: 'Check the email. It should look like name@example.com.',
  offline: 'No internet connection. Connect and try again.',
  limited: 'Too many tries. Wait an hour and try again.',
  unavailable: 'Sign-up didn’t go through. Try again in a minute.',
};
// Maior que a soma das esperas do servidor: 8 s do banco e 8 s do e-mail.
const TIMEOUT = 20000;
const HAS_DOMAIN = /@[^@]+\.[^@.]+$/;

const form = document.querySelector('form');
const input = form.elements.email;
const button = form.querySelector('button');
const error = document.getElementById('error');
const done = document.getElementById('done');
const buttonLabel = button.textContent;
let isSending = false;

function showError(code) {
  const isEmailProblem = ['empty', 'invalid_email'].includes(code);
  error.textContent = ERRORS[code] ?? '';
  if (isEmailProblem) {
    input.setAttribute('aria-invalid', 'true');
    input.focus();
  } else {
    input.removeAttribute('aria-invalid');
  }
}

function setSending(value) {
  isSending = value;
  input.readOnly = value;
  button.setAttribute('aria-disabled', String(value));
  button.textContent = value ? 'Joining…' : buttonLabel;
}

/** Troca o formulário pelo resultado e leva o foco até ele. */
function showDone({ title, text }, email) {
  done.querySelector('h2').textContent = title;
  done.querySelector('p').textContent = text(email);
  form.hidden = true;
  done.hidden = false;
  document.body.classList.add('joined');
  done.focus();
}

function findProblem() {
  if (!input.value.trim()) return 'empty';
  if (!input.validity.valid || !HAS_DOMAIN.test(input.value.trim())) return 'invalid_email';
  return navigator.onLine ? null : 'offline';
}

/** O servidor confere tudo de novo: esta página pode ser contornada. */
async function join(email) {
  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
      signal: AbortSignal.timeout(TIMEOUT),
    });
    return (await response.json()).status;
  } catch {
    return navigator.onLine ? 'unavailable' : 'offline';
  }
}

form.noValidate = true;
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (isSending) return;
  const problem = findProblem();
  showError(problem);
  if (problem) return;

  setSending(true);
  const email = input.value.trim();
  const status = await join(email);
  setSending(false);
  if (FEEDBACK[status]) showDone(FEEDBACK[status], email);
  else showError(ERRORS[status] ? status : 'unavailable');
});
input.addEventListener('input', () => showError(null));
input.addEventListener('focus', () => document.body.classList.add('typing'));
input.addEventListener('blur', () => document.body.classList.remove('typing'));
