function updateHubPopoverLanguage(lang) {
  var isEn = lang === 'en';
  
  // Header
  var headerEl = document.getElementById('lbl-dock-popover-header');
  if (headerEl) {
    headerEl.textContent = isEn ? 'Hub Services' : 'ჰაბის სერვისები';
  }
  
  // Update titles and subtitles
  var titles = document.querySelectorAll('.dock-hub-item-title');
  titles.forEach(function(el) {
    var val = isEn ? el.getAttribute('data-en') : el.getAttribute('data-ka');
    if (val) el.textContent = val;
  });
  
  var subtitles = document.querySelectorAll('.dock-hub-item-subtitle');
  subtitles.forEach(function(el) {
    var val = isEn ? el.getAttribute('data-en') : el.getAttribute('data-ka');
    if (val) el.textContent = val;
  });
}

// Helper to open portal link
function openHubPortalLink(event, path) {
  if (event) {
    event.stopPropagation();
    event.preventDefault();
  }
  var isEn = (
    (typeof currentLanguage !== 'undefined' && currentLanguage === 'en') ||
    document.documentElement.lang === 'en' ||
    window.location.pathname.indexOf('/en') !== -1
  );
  var baseUrl = isEn ? 'https://inclusivehub.ge/en' : 'https://inclusivehub.ge';
  var cleanPath = path.indexOf('/') === 0 ? path : '/' + path;
  window.open(baseUrl + cleanPath, '_blank');
}

// Hook into switchLanguage or DOMContentLoaded
document.addEventListener('DOMContentLoaded', function() {
  var initialLang = (typeof currentLanguage !== 'undefined') ? currentLanguage : (window.location.pathname.indexOf('/en') !== -1 ? 'en' : 'ge');
  updateHubPopoverLanguage(initialLang);
});

// Observe changes or wrap switchLanguage
if (typeof window.switchLanguage === 'function') {
  var origSwitchLanguage = window.switchLanguage;
  window.switchLanguage = function(lang) {
    origSwitchLanguage(lang);
    updateHubPopoverLanguage(lang);
  };
} else {
  // Interval fallback to attach hook once switchLanguage is ready
  var checkTimer = setInterval(function() {
    if (typeof window.switchLanguage === 'function' && !window.switchLanguage._hubHooked) {
      var orig = window.switchLanguage;
      window.switchLanguage = function(lang) {
        orig(lang);
        updateHubPopoverLanguage(lang);
      };
      window.switchLanguage._hubHooked = true;
      clearInterval(checkTimer);
    }
  }, 200);
};
