/* Shared guard covers drawer, modal, v2 and Google registration fetches. */
(() => {
  'use strict';
  const originalFetch = window.fetch.bind(window);
  const endpoint = new URL('../../auth.php', document.currentScript.src);
  const actions = new Set(['login', 'register', 'complete_google_register', 'complete_facebook_register']);
  const entries = new WeakMap();
  let configuration, library, busy = false;
  const en = () => typeof currentLanguage !== 'undefined' ? currentLanguage === 'en' : document.documentElement.lang === 'en';
  const message = () => en() ? 'Please complete the security check and try again.' : 'გაიარეთ უსაფრთხოების შემოწმება და სცადეთ ხელახლა.';
  const verificationFailed = () => new Response(JSON.stringify({success:false,error:message(),code:'turnstile_required'}),{status:403,headers:{'Content-Type':'application/json'}});
  function config() {
    return configuration ||= originalFetch(new URL('?action=turnstile', endpoint), {cache:'no-store'})
      .then(r => { if (!r.ok) throw Error('configuration'); return r.json(); })
      .then(c => { if (!c.site_key) throw Error('configuration'); return c; })
      .catch(e => { configuration = null; throw e; });
  }
  function loadLibrary() {
    if (window.turnstile) return Promise.resolve();
    if (library) return library;
    library = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const timeout = setTimeout(() => { script.remove(); library = null; reject(Error('timeout')); }, 20000);
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.onload = () => { clearTimeout(timeout); resolve(); };
      script.onerror = () => { clearTimeout(timeout); script.remove(); library = null; reject(Error('network')); };
      document.head.append(script);
    });
    return library;
  }
  function activeForm(action) {
    if (action === 'place_request') {
      const form = document.getElementById('wizard-data-form');
      return form?.getClientRects().length ? form : null;
    }
    const selectors = action === 'login'
      ? '#drawer-login-form, #auth-modal form, #account-form'
      : action === 'register' ? '#drawer-register-form, #auth-modal form, #account-form' : '#google-role-modal form';
    const forms = [...document.querySelectorAll(selectors)].filter(form => form.getClientRects().length && getComputedStyle(form).visibility === 'visible');
    if (action === 'login') return forms.find(f => f.querySelector('#drawer-login-user,#login-username,#a-user'));
    if (action === 'register') return forms.find(f => f.querySelector('#drawer-reg-name,#reg-fullname,#a-name'));
    return forms[0];
  }
  async function prepare(form, action) {
    const existing = entries.get(form);
    if (existing?.action === action) return existing;
    if (existing) {
      existing.reject?.(Error('action changed'));
      if (existing.id !== null) turnstile.remove(existing.id);
      existing.status.parentNode.remove();
    }
    const box = document.createElement('div');
    box.style.cssText = 'width:100%;min-width:0;margin:12px 0;';
    const status = document.createElement('p');
    status.style.cssText = 'font-size:12px;line-height:1.5;color:var(--text-muted,#656565);margin:6px 0';
    status.setAttribute('role','status');
    status.textContent = en() ? 'Security check' : 'უსაფრთხოების შემოწმება';
    const target = document.createElement('div');
    const retry=document.createElement('button');retry.type='button';retry.hidden=true;
    retry.textContent=en()?'Retry security check':'უსაფრთხოების შემოწმების ხელახლა ჩატვირთვა';
    retry.style.cssText='padding:8px 10px;border:1px solid #fddfd1;border-radius:9px;background:transparent;color:var(--text-main,#7a2d06);font:inherit;font-size:12px;cursor:pointer';
    box.append(target,status,retry);
    retry.onclick=()=>{const previous=entries.get(form);previous?.reject?.(Error('retry'));if(previous?.id!=null&&window.turnstile){turnstile.remove(previous.id);previous.id=null;}entries.delete(form);box.remove();prepare(form,action).catch(()=>{});};
    const button = form.querySelector('[type="submit"]');
    if (button?.parentNode === form) form.insertBefore(box,button); else form.append(box);
    const state = {id:null,token:'',resolve:null,reject:null,status,action,ready:null};
    entries.set(form,state);
    state.ready = (async () => {
      const [c] = await Promise.all([config(),loadLibrary()]);
      if (!form.isConnected || entries.get(form) !== state) throw Error('closed');
      state.id = turnstile.render(target, {
        sitekey:c.site_key,action,size:'flexible',theme:'auto',language:en()?'en':'auto',
        callback(token) { state.token=token;retry.hidden=true;status.textContent='';state.resolve?.(token);state.resolve=null;state.reject=null; },
        'expired-callback'() { state.token='';status.textContent=message(); },
        'error-callback'(code) { state.token='';retry.hidden=false;status.textContent=message()+(code?' ('+code+')':'');state.reject?.(Error('challenge'));state.resolve=null;state.reject=null;return true; },
        'timeout-callback'() { state.token='';retry.hidden=false;status.textContent=message();state.reject?.(Error('timeout')); },
      });
    })().catch(e => { status.textContent=message();retry.hidden=false;state.failed=true;throw e; });
    // Open forms can begin the check before submit. Keep errors handled until submit.
    state.ready.catch(() => {});
    return state;
  }
  async function tokenFor(action, form = activeForm(action)) {
    let dialog;
    if (!form) {
      dialog=document.createElement('dialog');dialog.style.cssText='border:1px solid #fddfd1;border-radius:18px;padding:20px;width:min(340px,85vw);color:#272727';
      form=document.createElement('form');
      const close=document.createElement('button');close.type='button';close.textContent=en()?'Cancel':'გაუქმება';
      close.onclick=()=>dialog.close();form.append(close);dialog.append(form);document.body.append(dialog);dialog.showModal();
    }
    const previous=entries.get(form);
    if(previous?.failed){if(previous.id!==null&&window.turnstile)turnstile.remove(previous.id);previous.status.parentNode.remove();entries.delete(form);}
    const state = await prepare(form,action);
    try { await state.ready; } catch(e) { dialog?.remove();throw e; }
    if (state.token && turnstile.isExpired?.(state.id)) {
      state.token = '';
      turnstile.reset(state.id);
    }
    let timer;
    try {
      const token = state.token || await new Promise((resolve,reject) => {
        state.resolve=resolve;state.reject=reject;
        timer=setTimeout(()=>reject(Error('timeout')),90000);
        if (dialog) dialog.onclose=()=>reject(Error('cancelled'));
      });
      state.token='';
      return {token,state,dialog,form};
    } catch(e) {
      if (state.id !== null) turnstile.reset(state.id);
      dialog?.remove();throw e;
    } finally {clearTimeout(timer);state.resolve=null;state.reject=null;}
  }
  function resetCheck(check) {
    check.state.token='';
    try {
      if (check.dialog) turnstile.remove(check.state.id);
      else turnstile.reset(check.state.id);
    } catch {
      check.state.failed = true;
    } finally {
      check.dialog?.remove();
    }
  }
  window.fetch = async function(input, options) {
    const url = new URL(input instanceof Request ? input.url : input,location.href);
    const legacyRequest = url.pathname === new URL('submit_place_request.php', endpoint).pathname;
    const action = legacyRequest ? 'place_request' : url.searchParams.get('action');
    if (url.origin !== endpoint.origin || (!legacyRequest && (url.pathname !== endpoint.pathname || !actions.has(action))) || (options?.method || (input instanceof Request ? input.method : 'GET')).toUpperCase() !== 'POST') return originalFetch(input,options);
    if (busy) return new Response(JSON.stringify({success:false,error:message()}),{status:409,headers:{'Content-Type':'application/json'}});
    busy=true;let check;
    try {
      const body=JSON.parse(options?.body || await input.clone().text());
      check=await tokenFor(action);
      const send = token => originalFetch(input,{...options,body:JSON.stringify({...body,turnstile_token:token})});
      let response = await send(check.token);
      const rejectedCheck = async reply => reply.status === 403 &&
        (await reply.clone().json().catch(() => null))?.code === 'turnstile_required';
      if (action === 'login' && await rejectedCheck(response)) {
        if (check.dialog || activeForm(action) !== check.form) return verificationFailed();
        const form = check.form;
        resetCheck(check);
        check = null;
        check = await tokenFor(action,form);
        response = await send(check.token);
        if (await rejectedCheck(response)) return verificationFailed();
      }
      if((action === 'register' || action === 'complete_facebook_register') && typeof window.imvVerifyEmail === 'function') {
        const result = await response.clone().json();
        if(result.verification_required) {
          const verified = await window.imvVerifyEmail(result);
          return new Response(JSON.stringify(verified),{status:200,headers:{'Content-Type':'application/json'}});
        }
      }
      return response;
    } catch(e) {
      return verificationFailed();
    } finally {
      busy=false;
      if (check) resetCheck(check);
    }
  };
  let queued=false;
  function mountVisible() {
    if (queued) return;queued=true;
    requestAnimationFrame(() => {
      queued=false;
      // Prepared forms need no geometry reads on subsequent UI mutations.
      for(const form of document.querySelectorAll('#drawer-login-form,#drawer-register-form,#auth-modal form,#account-form')){
        if(entries.has(form))continue;
        const owner=form.closest('#drawer-view-auth,#auth-modal,#google-role-modal');
        if(owner&&!owner.classList.contains('active')&&!owner.matches('dialog[open]')&&!owner.closest('#auth-modal.active'))continue;
        if(!form.getClientRects().length)continue;
        const action=form.querySelector('#drawer-reg-name,#reg-fullname,#a-name')?'register':'login';
        prepare(form,action).catch(()=>{});
      }
    });
  }
  new MutationObserver(records => {
    // Only auth containers or their visibility ancestors can reveal a challenge.
    const scope='#drawer-view-auth,#auth-modal,#account-form,#google-role-modal,#desktop-account-panel';
    if(records.some(record=>{
      const target=record.target;if(!(target instanceof Element))return false;
      if(target.matches('body,.desktop-left-column')||target.closest(scope))return true;
      return record.type==='childList'&&[...record.addedNodes].some(node=>node instanceof Element&&(node.matches(scope)||node.querySelector(scope)));
    }))mountVisible();
  }).observe(document.body || document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['style','class']});
  mountVisible();
})();
