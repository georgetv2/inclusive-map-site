/* Password registration stays pending until the email code is verified. */
(() => {
  const endpoint = new URL('../../auth.php', document.currentScript.src);
  const rawFetch = window.fetch.bind(window);
  const en = () => document.documentElement.lang === 'en';
  const t = (ka, english) => en() ? english : ka;
  let active;
  window.imvVerifyEmail = (initial) => {
    if (active) return active;
    active = new Promise(resolve => {
      let challenge = initial, busy = false, resolved = false;
      const previousFocus = document.activeElement;
      const dialog = document.createElement('dialog');
      dialog.className = 'email-verification-dialog';
      dialog.setAttribute('aria-labelledby', 'email-verification-title');
      dialog.innerHTML = `<form novalidate><div class="ev-heading"><h2 id="email-verification-title"></h2><button type="button" data-ev-cancel aria-label="${t('დახურვა','Close')}">×</button></div><p data-ev-copy></p><label for="email-verification-code">${t('8-ნიშნა კოდი','8-digit code')}</label><input id="email-verification-code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{8}" maxlength="8" required><p class="ev-status" role="status" aria-live="polite"></p><button type="submit" class="ev-submit">${t('ელფოსტის დადასტურება','Verify email')}</button><button type="button" class="ev-resend">${t('კოდის ხელახლა გაგზავნა','Resend code')}</button><button type="button" class="ev-edit">${t('ელფოსტის შეცვლა / უკან','Change email / Back')}</button></form>`;
      const form = dialog.querySelector('form'), field = form.elements.code;
      const status = dialog.querySelector('.ev-status'), resend = dialog.querySelector('.ev-resend');
      let nextSend = Date.now() + (initial.retry_after || 0) * 1000;
      function copy() {
        dialog.querySelector('h2').textContent = t('დაადასტურე ელფოსტა','Verify your email');
        dialog.querySelector('[data-ev-copy]').textContent = t(`კოდი გამოგიგზავნეთ მისამართზე ${challenge.email_hint}. მოქმედებს 10 წუთი. შეამოწმე სპამის საქაღალდეც.`, `We sent a code to ${challenge.email_hint}. It expires in 10 minutes. Check your spam folder too.`);
      }
      function buttons() {
        const seconds = Math.max(0, Math.ceil((nextSend - Date.now()) / 1000));
        resend.disabled = busy || seconds > 0;
        resend.textContent = seconds ? t(`ხელახლა გაგზავნა (${seconds} წმ)`,`Resend (${seconds}s)`) : t('კოდის ხელახლა გაგზავნა','Resend code');
        form.querySelector('[type=submit]').disabled = busy;
        dialog.querySelectorAll('[data-ev-cancel],.ev-edit').forEach(b => b.disabled = busy);
        field.disabled = busy;
      }
      function finish(result) {
        if (resolved) return; resolved = true; clearInterval(timer); dialog.close(); dialog.remove(); active = null;
        if (previousFocus?.isConnected) previousFocus.focus(); resolve(result);
      }
      async function request(action, extra = {}) {
        const response = await rawFetch(new URL('?action=' + action, endpoint), {method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({challenge:challenge.challenge,...extra})});
        return response.json();
      }
      async function cancel() {
        if (busy) return;
        busy = true; buttons();
        try { await request('cancel_email_verification'); } catch (_) { /* Safe local dismissal; server pending expires. */ }
        finish({success:false,cancelled:true,error:t('რეგისტრაცია ჯერ არ დასრულებულა. შეგიძლია თავიდან სცადო.','Registration is not complete. You can try again.')});
      }
      form.onsubmit = async event => {
        event.preventDefault(); if (busy) return;
        const code = field.value.trim();
        if (!/^[0-9]{8}$/.test(code)) { status.textContent=t('შეიყვანე 8-ნიშნა კოდი.','Enter the 8-digit code.'); field.focus(); return; }
        busy=true; buttons(); status.textContent=t('მოწმდება…','Checking…');
        try { const data=await request('verify_email',{code}); if(data.success && data.user) return finish(data); status.textContent=data.error || t('სცადე ხელახლა.','Please retry.'); }
        catch (_) { status.textContent=t('კავშირი ვერ დამყარდა. კოდი შენარჩუნებულია; სცადე ხელახლა.','Connection failed. Your code is kept; please retry.'); }
        finally { busy=false; if(!resolved){buttons();field.focus();} }
      };
      resend.onclick = async () => {
        if(busy || Date.now()<nextSend)return; busy=true;buttons();
        try { const data=await request('resend_email_code'); if(data.success&&data.verification_required){challenge=data;nextSend=Date.now()+data.retry_after*1000;field.value='';copy();status.textContent=t('ახალი კოდი გაიგზავნა. ძველი აღარ მოქმედებს.','A new code was sent. The old code is no longer valid.');} else status.textContent=data.error; }
        catch (_) {status.textContent=t('კოდი ვერ გაიგზავნა. სცადე ხელახლა.','Could not send the code. Please retry.');}
        finally {busy=false;buttons();}
      };
      dialog.querySelectorAll('[data-ev-cancel],.ev-edit').forEach(b=>b.onclick=cancel);
      dialog.addEventListener('cancel',event=>{event.preventDefault();cancel();});
      const timer=setInterval(buttons,1000); copy();buttons();document.body.append(dialog);dialog.showModal();field.focus();
    });
    return active;
  };
  document.addEventListener('DOMContentLoaded', async () => {
    if(typeof currentUser !== 'undefined' && currentUser?.id)return;
    try {
      const response=await rawFetch(new URL('?action=email_verification_status',endpoint),{cache:'no-store',credentials:'same-origin'});
      const pending=await response.json();if(!pending.verification_required)return;
      const result=await window.imvVerifyEmail(pending);if(!result.success||!result.user)return;
      if(typeof currentUser !== 'undefined')currentUser=result.user;
      try{localStorage.setItem('inclusivehub_user',JSON.stringify(result.user));}catch(_){}
      window.updateAuthProfileUI?.();window.closeAuthModal?.();window.startNotificationPolling?.();
      window.switchDrawerView?.('cabinet',{source:'email-confirmed'});
    }catch(_){ /* Normal registration and login stay usable when status cannot load. */ }
  });
})();
