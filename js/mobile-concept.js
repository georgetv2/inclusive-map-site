document.addEventListener('DOMContentLoaded',function(){
 if(window.innerWidth>768)return;
 document.body.classList.add('mobile-concept');
 var actions=document.querySelector('header .header-actions');
 var lang=actions&&actions.querySelector('.lang-switcher');
 var theme=actions&&actions.querySelector('#theme-toggle');
 if(!actions||!lang||!theme)return;
 var btn=document.createElement('button');
 btn.type='button';btn.className='concept-more-btn';btn.setAttribute('aria-label','More settings');btn.setAttribute('aria-expanded','false');
 btn.innerHTML='<span class="material-symbols-rounded" aria-hidden="true">more_horiz</span>';
 var menu=document.createElement('div');menu.className='concept-more-menu';menu.setAttribute('role','dialog');
 actions.appendChild(btn);document.body.appendChild(menu);menu.appendChild(lang);menu.appendChild(theme);
 var label=document.createElement('span');label.className='concept-theme-label';label.textContent=(window.currentLanguage==='en'?'Theme':'\u10D7\u10D4\u10DB\u10D0');theme.appendChild(label);
 btn.addEventListener('click',function(e){e.stopPropagation();var open=menu.classList.toggle('open');btn.setAttribute('aria-expanded',String(open));});
 menu.addEventListener('click',function(e){e.stopPropagation();});
 document.addEventListener('click',function(){menu.classList.remove('open');btn.setAttribute('aria-expanded','false');});
 window.addEventListener('resize',function(){if(window.innerWidth>768)menu.classList.remove('open');});
});
