/**
 * Formulário de contato: valida no navegador e envia para /api/contato (Worker).
 * Se o envio pelo site não estiver disponível, oferece mandar a mesma mensagem pelo WhatsApp.
 */
import { track } from './tracking';
import { getAttribution } from './attribution';
import { telefoneBrasileiro } from '../../../worker/antispam';

const WA = '5561996512782';

export function initContact() {
  document.querySelectorAll<HTMLFormElement>('form[data-contact]').forEach((form) => {
    const status = form.querySelector<HTMLElement>('.form__status')!;
    const btn = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    const tel = form.querySelector<HTMLInputElement>('input[name="telefone"]')!;

    // Máscara leve: (61) 99999-9999
    tel.addEventListener('input', () => {
      const d = tel.value.replace(/\D/g, '').slice(0, 11);
      tel.value = d.length > 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
    });

    const show = (kind: 'ok' | 'err' | 'info', html: string) => {
      status.hidden = false;
      status.className = `form__status is-${kind}`;
      status.innerHTML = html;
    };

    const validate = () => {
      const errors: string[] = [];
      const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
      const mark = (el: HTMLInputElement, bad: boolean, msg: string) => {
        el.setAttribute('aria-invalid', String(bad));
        if (bad) errors.push(msg);
      };
      mark(field('nome'), field('nome').value.trim().length < 2, 'Informe seu nome.');
      mark(field('telefone'), !telefoneBrasileiro(field('telefone').value), 'Confira o celular: informe DDD e número válidos.');
      const email = field('email').value.trim();
      mark(field('email'), !!email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Confira o e-mail ou deixe o campo em branco.');
      return errors;
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errors = validate();
      if (errors.length) {
        show('err', `<p>${errors.join(' ')}</p>`);
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
        return;
      }
      const data = Object.fromEntries(new FormData(form)) as Record<string, unknown> & Record<string, string>;
      data.pagina = location.pathname;
      Object.assign(data, getAttribution());
      btn.disabled = true;
      show('info', '<p>Enviando…</p>');
      try {
        const res = await fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
        const out = (await res.json().catch(() => ({}))) as { ok?: boolean };
        if (res.ok && out.ok) {
          form.reset();
          show('ok', '<p><strong>Mensagem enviada.</strong> A equipe retorna pelo celular informado, de segunda a sexta, das 14h às 18h.</p>');
          track('generate_lead', { method: 'formulario', topic: data.assunto });
          return;
        }
        throw new Error(String(res.status));
      } catch {
        const text = `Olá! Meu nome é ${data.nome}. Assunto: ${data.assunto}.${data.mensagem ? `\n\n${data.mensagem}` : ''}\n\nCelular: ${data.telefone}${data.email ? ` · E-mail: ${data.email}` : ''}`;
        const href = `https://wa.me/${WA}?text=${encodeURIComponent(text)}`;
        show('info', `<p>O envio pelo site não está disponível agora. Sua mensagem está pronta para ir pelo WhatsApp:</p><p><a class="btn btn--wa btn--sm" href="${href}" target="_blank" rel="noopener" data-track="whatsapp" data-topic="formulario">Enviar pelo WhatsApp</a></p>`);
      } finally {
        btn.disabled = false;
      }
    });
  });
}
