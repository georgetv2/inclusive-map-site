// Shared desktop drawer header and view labels.
function updateDrawerHeader(viewName) {

  const iconEl = document.getElementById('drawer-header-icon');
  const titleEl = document.getElementById('drawer-header-title');
  if (!iconEl || !titleEl) return;

  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  const viewMeta = {
    'volunteer-offer': {
      icon: '<span class="material-symbols-rounded">volunteer_activism</span>',
      title: isEn ? 'Offer help' : 'დახმარების შეთავაზება'
    },
    places: {
      icon: '<span class="material-symbols-rounded">place</span>',
      title: typeof isVolunteerMode !== 'undefined' && isVolunteerMode
        ? (isEn ? 'Missions' : 'მისიები')
        : (isEn ? 'Accessible places' : 'შშმ პირთათვის ადაპტირებული ობიექტები')
    },
    saved: {
      icon: '<span class="material-symbols-rounded">bookmark</span>',
      title: isEn ? 'Saved Places' : 'შენახული ობიექტები'
    },
    projects: {
      icon: '<span class="material-symbols-rounded">diversity_3</span>',
      title: isEn ? 'Community projects' : 'ერთობლივი პროექტები'
    },
    statistics: {
      icon: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 20h16M6 16v-5m6 5V4m6 12V8"/></svg>',
      title: isEn ? 'City statistics' : 'ქალაქების სტატისტიკა'
    },
    tourism: {
      icon: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8z"/></svg>',
      title: isEn ? 'Inclusive tourism' : 'ინკლუზიური ტურიზმი'
    },
    training: {
      icon: '<span class="material-symbols-rounded">school</span>',
      title: isEn ? 'Volunteer course' : 'მოხალისის კურსი'
    },
    navigator: {
      icon: '<span class="material-symbols-rounded">alt_route</span>',
      title: isEn ? 'Smart Navigator' : 'ჭკვიანი ნავიგატორი'
    },
    filters: {
      icon: '<span class="material-symbols-rounded">tune</span>',
      title: isEn ? 'Filter Options' : 'ადაპტაციის ფილტრები'
    },
    companion: {
      icon: '<span class="material-symbols-rounded">volunteer_activism</span>',
      title: isEn ? 'Request Companion' : 'მეგზურის მოთხოვნა'
    },
    scanner: {
      icon: '<span class="material-symbols-rounded">document_scanner</span>',
      title: isEn ? 'AI Accessibility Scanner' : 'AI სკანერი და ბარიერები'
    },
    assistant: {
      icon: '<span class="material-symbols-rounded">smart_toy</span>',
      title: isEn ? 'AI Assistant' : 'AI ინკლუზიური ასისტენტი'
    },
    hub: {
      icon: '<span class="material-symbols-rounded">public</span>',
      title: isEn ? 'Inclusive Hub Services' : 'ჰაბის სერვისები'
    },
    information: {
      icon: '<span class="material-symbols-rounded">info</span>',
      title: isEn ? 'Information' : 'ინფორმაცია'
    },
    auth: {
      icon: '<span class="material-symbols-rounded">login</span>',
      title: isEn ? 'Sign In / Register' : 'ავტორიზაცია / რეგისტრაცია'
    },
    cabinet: {
      icon: '<span class="material-symbols-rounded">person</span>',
      title: window.innerWidth > 768 ? (isEn ? 'Profile' : 'პროფილი') : (isEn ? 'User Profile & Missions' : 'პირადი კაბინეტი და მისიები')
    },
    'my-missions': {
      icon: '<span class="material-symbols-rounded">assignment</span>',
      title: isEn ? 'My missions' : 'ჩემი მისიები'
    },
    'public-profile': {
      icon: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
      title: isEn ? 'Public profile' : 'საჯარო პროფილი'
    },
    messages: {
      icon: '<span class="material-symbols-rounded">smart_toy</span>',
      title: isEn ? 'Chat' : 'ჩატი'
    }
  };

  const meta = viewMeta[viewName] || viewMeta.places;
  iconEl.setAttribute('aria-hidden', 'true');
  iconEl.innerHTML = meta.icon;
  titleEl.textContent = meta.title;
  const totalBadge = document.getElementById('drawer-cabinet-missions-total-badge');
  if (totalBadge) {
    let home = document.getElementById('drawer-missions-total-home');
    if (!home) { home = document.createElement('span'); home.id = 'drawer-missions-total-home'; home.hidden = true; totalBadge.before(home); }
    if (viewName === 'my-missions' && innerWidth > 768) titleEl.after(totalBadge);
    else home.after(totalBadge);
  }
  const expandButton = document.getElementById('drawer-expand-btn');
  if (expandButton && (viewName === 'places' || viewName === 'my-missions' || viewName === 'cabinet' || viewName === 'public-profile' || viewName === 'companion')) {
    expandButton.dataset.expandLabel = viewName === 'my-missions' ? (isEn ? 'Expand missions' : 'მისიების გადიდება') : viewName === 'companion'
      ? (isEn ? 'Expand companion request' : 'მეგზურის მოთხოვნის გადიდება')
      : viewName !== 'places'
      ? (isEn ? 'Expand profile' : 'პროფილის გადიდება')
      : (isEn ? 'Expand places' : 'სიის გადიდება');
    expandButton.dataset.restoreLabel = viewName === 'my-missions' ? (isEn ? 'Restore missions' : 'მისიების დაპატარავება') : viewName === 'companion'
      ? (isEn ? 'Restore companion request' : 'მეგზურის მოთხოვნის დაპატარავება')
      : viewName !== 'places'
      ? (isEn ? 'Restore profile' : 'პროფილის დაპატარავება')
      : (isEn ? 'Restore places' : 'სიის დაპატარავება');
    const label = expandButton.getAttribute('aria-pressed') === 'true'
      ? expandButton.dataset.restoreLabel : expandButton.dataset.expandLabel;
    expandButton.setAttribute('aria-label', label);
    expandButton.title = label;
  }
}
window.updateDrawerHeader = updateDrawerHeader;
