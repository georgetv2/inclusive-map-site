(function () {
  'use strict';
  function start() {
    const card = document.createElement('section');
    card.className = 'volunteer-demo';
    card.hidden = true;
    document.body.appendChild(card);
    let language;
    let dismissed = false;
    function sync() {
      const en = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
      const signedIn = typeof currentUser !== 'undefined' && !!currentUser?.id;
      const volunteer = typeof isVolunteerMode !== 'undefined' ? !!isVolunteerMode :
        !!document.querySelector('.mqc2-vol.active, #rail-btn-volunteer-toggle.active');
      if (!volunteer) dismissed = false;
      card.hidden = dismissed || signedIn || !volunteer || !!document.querySelector('#auth-modal.active');
      if (language === en) return;
      language = en;
      card.setAttribute('aria-label', en ? 'Example volunteer mission' : 'საჩვენებელი მისია');
      card.innerHTML = '<button type="button" class="volunteer-demo-close" aria-label="' + (en ? 'Close example mission' : 'საჩვენებელი მისიის დახურვა') + '">×</button>' +
        '<div class="volunteer-demo-kicker">' + (en ? 'NEW MISSION' : 'ახალი მისია') + '</div>' +
        '<div class="volunteer-demo-person"><img src="/assets/profile-covers/volunteer-1.webp" width="52" height="52" alt="" decoding="async"><div><h3>' + (en ? 'Keep Ani company' : 'გაუწიე ანის კომპანიონობა') + '</h3><p>' + (en ? 'Ani needs a companion to visit McDonald’s.' : 'ანის სჭირდება კომპანიონი მაკდონალდში წასასვლელად.') + '</p></div></div>' +
        '<div class="volunteer-demo-meta"><span>' + (en ? '1.2 km away' : 'მანძილი · 1.2 კმ') + '</span><span>' + (en ? 'In 2 days · 15:00' : '2 დღეში · 15:00') + '</span><span>' + (en ? 'About 1 hour' : 'დაახლოებით 1 საათი') + '</span></div>' +
        '<button type="button">' + (en ? 'Offer help' : 'დახმარების შეთავაზება') + '</button><small>' + (en ? 'Help someone get around, reach their destination or simply keep them company.' : 'დაეხმარე გადაადგილებაში, დანიშნულების ადგილამდე მისვლაში ან უბრალოდ გაუწიე კომპანიონობა.') + '</small>';
      card.querySelector('.volunteer-demo-close').addEventListener('click', function () {
        dismissed = true;
        sync();
      });
      card.querySelector('button:not(.volunteer-demo-close)').addEventListener('click', function () {
        if (typeof window.openAuthModal === 'function') window.openAuthModal();
        else window.location.href = '/?sign_in=1';
        sync();
      });
    }
    const observer = new MutationObserver(sync);
    for (const node of document.querySelectorAll('.mqc2-vol, #rail-btn-volunteer-toggle, #auth-modal, #cabinet-modal')) {
      observer.observe(node, {attributes: true, attributeFilter: ['class']});
    }
    document.addEventListener('click', () => queueMicrotask(sync));
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once: true});
  else start();
})();
