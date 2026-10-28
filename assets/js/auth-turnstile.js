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
    const selectors = action === 'login'
      ? '#drawer-login-form, #auth-modal form, #account-form'
      : action === 'register' ? '#drawer-register-form, #auth-modal form, #account-form' : '#google-role-modal form';
    const forms = [...document.querySelectorAll(selectors)].filter(el => el.getClientRects().length);
    if (action === 'login') return forms.find(f => f.querySelector('#drawer-login-user,#login-username,#a-user'));
    if (action === 'register') return forms.find(f => f.querySelector('#drawer-reg-name,#reg-fullname,#a-name'));
    return forms[0];
  }
  async function prepare(form, action) {
    if (entries.has(form)) return entries.get(form);
    const box = document.createElement('div');
    box.style.cssText = 'width:100%;min-width:0;margin:12px 0;';
    const status = document.createElement('p');
    status.style.cssText = 'font-size:12px;line-height:1.5;color:var(--text-muted,#556777);margin:6px 0';
    status.setAttribute('role','status');
    status.textContent = en() ? 'Security check' : 'უსაფრთხოების შემოწმება';
    const target = document.createElement('div');
    const retry=document.createElement('button');retry.type='button';retry.hidden=true;
    retry.textContent=en()?'Retry security check':'უსაფრთხოების შემოწმების ხელახლა ჩატვირთვა';
    retry.style.cssText='padding:8px 10px;border:1px solid #dbe7ef;border-radius:9px;background:transparent;color:var(--text-main,#26495e);font:inherit;font-size:12px;cursor:pointer';
    box.append(target,status,retry);
    retry.onclick=()=>{const previous=entries.get(form);previous?.reject?.(Error('retry'));if(previous?.id!=null&&window.turnstile){turnstile.remove(previous.id);previous.id=null;}entries.delete(form);box.remove();prepare(form,action).catch(()=>{});};
    const button = form.querySelector('[type="submit"]');
    if (button?.parentNode === form) form.insertBefore(box,button); else form.append(box);
    const state = {id:null,token:'',resolve:null,reject:null,status,action,ready:null};
    entries.set(form,state);
    state.ready = (async () => {
      const [c] = await Promise.all([config(),loadLibrary()]);
      if (!form.isConnected) throw Error('closed');
      state.id = turnstile.render(target, {
        sitekey:c.site_key,action,size:'flexible',theme:'auto',language:en()?'en':'auto',
        callback(token) { state.token=token;retry.hidden=true;status.textContent='';state.resolve?.(token);state.resolve=null;state.reject=null; },
        'expired-callback'() { state.token='';status.textContent=message();turnstile.reset(state.id); },
        'error-callback'(code) { state.token='';retry.hidden=false;status.textContent=message()+(code?' ('+code+')':'');state.reject?.(Error('challenge'));state.resolve=null;state.reject=null;return true; },
        'timeout-callback'() { state.token='';retry.hidden=false;status.textContent=message();state.reject?.(Error('timeout')); },
      });
    })().catch(e => { status.textContent=message();retry.hidden=false;state.failed=true;throw e; });
    // Open forms can begin the check before submit. Keep errors handled until submit.
    state.ready.catch(() => {});
    return state;
  }
  async function tokenFor(action) {
    let form = activeForm(action), dialog;
    if (!form) {
      dialog=document.createElement('dialog');dialog.style.cssText='border:1px solid #dbe7ef;border-radius:18px;padding:20px;width:min(340px,85vw);color:#172937';
      form=document.createElement('form');
      const close=document.createElement('button');close.type='button';close.textContent=en()?'Cancel':'გაუქმება';
      close.onclick=()=>dialog.close();form.append(close);dialog.append(form);document.body.append(dialog);dialog.showModal();
    }
    const previous=entries.get(form);
    if(previous?.failed){if(previous.id!==null&&window.turnstile)turnstile.remove(previous.id);previous.status.parentNode.remove();entries.delete(form);}
    const state = await prepare(form,action);
    try { await state.ready; } catch(e) { dialog?.remove();throw e; }
    let timer;
    try {
      const token = state.token || await new Promise((resolve,reject) => {
        state.resolve=resolve;state.reject=reject;
        timer=setTimeout(()=>reject(Error('timeout')),90000);
        if (dialog) dialog.onclose=()=>reject(Error('cancelled'));
      });
      state.token='';
      return {token,state,dialog};
    } catch(e) {
      if (state.id !== null) turnstile.reset(state.id);
      dialog?.remove();throw e;
    } finally {clearTimeout(timer);state.resolve=null;state.reject=null;}
  }
  window.fetch = async function(input, options) {
    const url = new URL(input instanceof Request ? input.url : input,location.href);
    const action=url.searchParams.get('action');
    if (url.origin !== endpoint.origin || url.pathname !== endpoint.pathname || !actions.has(action) || (options?.method || (input instanceof Request ? input.method : 'GET')).toUpperCase() !== 'POST') return originalFetch(input,options);
    if (busy) return new Response(JSON.stringify({success:false,error:message()}),{status:409,headers:{'Content-Type':'application/json'}});
    busy=true;let check;
    try {
      const body=JSON.parse(options?.body || await input.clone().text());
      check=await tokenFor(action);
      const response = await originalFetch(input,{...options,body:JSON.stringify({...body,turnstile_token:check.token})});
      if((action === 'register' || action === 'complete_facebook_register') && typeof window.imvVerifyEmail === 'function') {
        const result = await response.clone().json();
        if(result.verification_required) {
          const verified = await window.imvVerifyEmail(result);
          return new Response(JSON.stringify(verified),{status:200,headers:{'Content-Type':'application/json'}});
        }
      }
      return response;
    } catch(e) {
      return new Response(JSON.stringify({success:false,error:message(),code:'turnstile_required'}),{status:403,headers:{'Content-Type':'application/json'}});
    } finally {
      busy=false;
      if (check) {check.state.token='';turnstile.reset(check.state.id);check.dialog?.remove();}
    }
  };
  let queued=false;
  function mountVisible() {
    if (queued) return;queued=true;
    requestAnimationFrame(() => {queued=false;for(const action of ['login','register']){const form=activeForm(action);if(form&&!entries.has(form))prepare(form,action).catch(()=>{});}});
  }
  new MutationObserver(records => {
    // Mapbox changes marker transforms every frame; these cannot reveal an auth form.
    if (records.every(record => record.target instanceof Element && record.target.closest('.mapboxgl-map,.maplibregl-map'))) return;
    mountVisible();
  }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['style','class']});
  mountVisible();
})();
