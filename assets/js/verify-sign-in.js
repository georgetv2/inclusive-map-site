/* Same account, separate host-only sessions. No tokens are stored in browser storage. */
(()=>{
 if(new URLSearchParams(location.search).get('verify_login')!=='1')return;
 let prompted=false,busy=false,attempts=0;
 const timer=setInterval(async()=>{
  if(busy||++attempts>600){if(attempts>600)clearInterval(timer);return;}busy=true;
  try{const response=await fetch('/verify-auth.php?status=1',{cache:'no-store'});if(!response.ok){clearInterval(timer);return;}const data=await response.json();
   if(data.ready){
    clearInterval(timer);
    const target=new URL(data.url);
    if(target.origin==='https://verify.inclusivemap.app'&&target.pathname==='/auth.php'&&!target.username&&!target.password
      &&/^[a-f0-9]{64}$/.test(target.searchParams.get('code')||'')
      &&/^[a-f0-9]{64}$/.test(target.searchParams.get('state')||'')){
     location.replace(target.href);return;
    }
   }
   if(!prompted&&typeof window.openAuthModal==='function'){window.openAuthModal();prompted=true;}
  }catch{}finally{busy=false;}
 },1000);
})();
