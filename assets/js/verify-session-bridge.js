/* First-party session/password bridge; the main site's login and Turnstile stay authoritative. */
(()=>{
 'use strict';
 const portal='https://verify.inclusivemap.app',state=document.body.dataset.state;
 let widget=null,token='',loading=null,busy=false,language='ka',theme='light';
 const send=(type,extra={})=>parent.postMessage({type:'imv.verify.'+type,state,...extra},portal);
 async function checkSession(){
  const response=await fetch('/verify-auth.php?status=1&embed_status=1&state='+encodeURIComponent(state),{cache:'no-store'});
  if(!response.ok)throw Error('session_unavailable');const result=await response.json();
  if(!result.ready){send('no-session');return false;}
  const url=new URL(result.url),code=url.searchParams.get('code');
  if(url.origin!==portal||url.pathname!=='/auth.php'||url.username||url.password
    ||url.searchParams.get('state')!==state||!/^[a-f0-9]{64}$/.test(code||''))throw Error('invalid_session');
  send('session',{code});return true;
 }
 function library(){
  if(window.turnstile)return Promise.resolve();
  if(loading)return loading;
  loading=new Promise((resolve,reject)=>{const script=document.createElement('script');const timeout=setTimeout(()=>reject(Error('security_unavailable')),20000);script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.onload=()=>{clearTimeout(timeout);resolve();};script.onerror=()=>{clearTimeout(timeout);loading=null;reject(Error('security_unavailable'));};document.head.append(script);});return loading;
 }
 async function prepare(){
  if(widget!==null)return;const sitekey=document.body.dataset.sitekey;if(!sitekey)throw Error('security_unavailable');await library();
  widget=turnstile.render(document.getElementById('security-check'),{sitekey,action:'login',theme,language:language==='en'?'en':'auto',size:innerWidth<300?'compact':'flexible',
   callback(value){token=value;send('security-ready');},
   'expired-callback'(){token='';send('security-wait');turnstile.reset(widget);},
   'error-callback'(){token='';send('error',{error:'security_unavailable'});return true;},
   'timeout-callback'(){token='';send('error',{error:'security_unavailable'});}
  });
 }
 addEventListener('message',async event=>{
  if(event.origin!==portal||event.source!==parent||event.data?.state!==state)return;
  if(event.data.type==='imv.verify.prepare'){
   language=event.data.language==='en'?'en':'ka';theme=event.data.theme==='dark'?'dark':'light';
   try{await prepare();}catch{send('error',{error:'security_unavailable'});}return;
  }
  if(event.data.type!=='imv.verify.login'||busy)return;
  if(!token){send('error',{error:'security_pending'});return;}
  const email=String(event.data.email||'').trim(),password=String(event.data.password||'');
  if(email.length>254||password.length>1024){send('error',{error:'invalid_credentials'});return;}
  busy=true;
  try{
   const response=await fetch('/auth.php?action=login',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,turnstile_token:token})});
   const result=await response.json();
   if(!response.ok||!result.success){send('error',{error:result.code==='turnstile_required'?'security_unavailable':'invalid_credentials'});return;}
   if(!await checkSession())throw Error('session_unavailable');
  }catch{send('error',{error:'session_unavailable'});}finally{busy=false;token='';send('security-wait');if(widget!==null)turnstile.reset(widget);}
 });
 if(typeof ResizeObserver==='function')new ResizeObserver(()=>send('height',{height:Math.min(340,Math.max(70,document.body.scrollHeight))})).observe(document.body);
 send('bridge-ready');
 if(document.body.dataset.mode==='check')checkSession().catch(()=>send('no-session'));
})();
