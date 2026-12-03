// Inline modal error notifications
function showModalError(modalId, message) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  const errorEl = modal.querySelector('.modal-error-message');
  if (errorEl) {
    errorEl.textContent = message;
    errorEl.style.display = 'block';
  } else {
    console.error("Modal error element not found in modal:", modalId, message);
  }
}

// Clear inline modal error
function clearModalError(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  const errorEl = modal.querySelector('.modal-error-message');
  if (errorEl) {
    errorEl.textContent = '';
    errorEl.style.display = 'none';
  }
}

// Show custom toast notification
let siteFeedbackCleanup = null;
function showToast(message, type = 'success') {
  if (siteFeedbackCleanup) siteFeedbackCleanup();
  const container = document.getElementById('toast-container');
  if (!container) return;
  const originalParent = container.parentElement;
  const toast = document.createElement('div');
  toast.className = 'site-feedback';
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
  toast.style.cssText = 'display:flex;align-items:center;gap:10px;padding:12px 14px;background:var(--card-bg,#fff);color:var(--heading,#171717);border:1px solid var(--border,#e7e7e7);border-radius:10px;box-shadow:0 3px 12px rgba(23,23,23,.07);font-family:var(--font-firago);font-size:13px;font-weight:400;line-height:1.5;pointer-events:auto;box-sizing:border-box;width:100%;';
  const color = type === 'error' ? '#b91c1c' : type === 'warning' ? '#a16207' : type === 'info' ? '#da500b' : '#15803d';
  const paths = type === 'success' ? '<path d="m7 12 3 3 7-7"/>' : type === 'error' ? '<path d="m9 9 6 6m0-6-6 6"/>' : '<path d="M12 11v5m0-9v1"/>';
  toast.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="' + color + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink:0"><circle cx="12" cy="12" r="9"/>' + paths + '</svg><span style="flex:1;min-width:0;overflow-wrap:anywhere"></span><button type="button" style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:0;border-radius:6px;background:var(--palette-surface, #f8f8f8);color:#737373;flex-shrink:0;cursor:pointer"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg></button>';
  const text = document.createElement('div');
  text.innerHTML = String(message);
  toast.querySelector('span').textContent = text.textContent;
  toast.querySelector('button').setAttribute('aria-label', typeof currentLanguage !== 'undefined' && currentLanguage === 'en' ? 'Dismiss notification' : 'შეტყობინების დახურვა');
  container.replaceChildren(toast);
  container.style.cssText = 'position:fixed;z-index:200000;display:block;pointer-events:none;width:min(340px,calc(100vw - 32px));max-width:none;';
  const visible = element => {const r=element.getBoundingClientRect();if(!r.width||!r.height)return false;for(let node=element;node;node=node.parentElement){const style=getComputedStyle(node);if(style.visibility==='hidden'||style.display==='none'||style.opacity==='0')return false;}return true;};
  const place = () => {
    if (container.parentElement !== originalParent) originalParent.appendChild(container);
    container.style.position='fixed';container.style.margin='0';container.style.width='min(340px,calc(100vw - 32px))';
    container.style.top='auto';container.style.left='auto';container.style.right='16px';container.style.bottom='16px';
    const viewport = window.visualViewport;
    const left=viewport?.offsetLeft||0, top=viewport?.offsetTop||0, width=viewport?.width||innerWidth, height=viewport?.height||innerHeight;
    const w=container.getBoundingClientRect().width,h=container.getBoundingClientRect().height;
    const panels=[...document.querySelectorAll('header,#cookie-consent,.map-floating-filter-bar,.desktop-left-column,#apple-desktop-rail,.mobile-nav-bar,.mobile-quick-controls-v2,#search-box-wrapper,.mapboxgl-popup,.mapboxgl-control-container .mapboxgl-ctrl,.scanner-modal-content,.modal-content,.mobile-search-container,.mobile-top-controls,.search-container')].filter(visible);
    const rects=panels.map(el=>el.getBoundingClientRect());
    const xs=[left+width-w-16,left+(width-w)/2,left+16];
    const ys=[top+height-h-16,top+height-h-100,top+height*.65,top+height*.45,top+140,top+16];
    for(const y of ys)for(const x of xs){if(x<left+8||y<top+8||x+w>left+width-8)continue;if(rects.some(r=>x<r.right+8&&x+w>r.left-8&&y<r.bottom+8&&y+h>r.top-8))continue;container.style.left=x+'px';container.style.top=y+'px';container.style.right='auto';container.style.bottom='auto';return;}
    // If no free map space remains, reserve a row inside the visible panel.
    const host=panels.find(el=>el.matches('.scanner-modal-content,.modal-content'))||panels.find(el=>el.matches('.desktop-left-column'));
    if(host){host.prepend(container);container.style.cssText='position:relative;display:block;flex:0 0 auto;align-self:stretch;width:auto;margin:8px 12px;pointer-events:none;z-index:200000;';}
  };
  place();
  window.addEventListener('resize',place);
  window.visualViewport?.addEventListener('resize',place);
  let layoutTimer;
  const observer = new MutationObserver(records => {
    if (!records.some(record => !container.contains(record.target) && ![...record.addedNodes, ...record.removedNodes].includes(container))) return;
    clearTimeout(layoutTimer);layoutTimer=setTimeout(place,80);
  });
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style','hidden']});
  const dismiss = () => {clearTimeout(timer);clearTimeout(layoutTimer);observer.disconnect();window.removeEventListener('resize',place);window.visualViewport?.removeEventListener('resize',place);container.replaceChildren();originalParent.appendChild(container);container.style.display='none';siteFeedbackCleanup=null;};
  const timer=setTimeout(dismiss,type==='error'?6500:4000);
  toast.querySelector('button').addEventListener('click',dismiss);
  siteFeedbackCleanup=dismiss;
}

// Update Cabinet Notification Dot visibility
function updateCabinetBadge(show) {
  const dotDesktop = document.getElementById('cabinet-dot-desktop');
  const dotMobile = document.getElementById('cabinet-dot-mobile');
  const display = show ? 'block' : 'none';
  if (dotDesktop && dotDesktop.style.display !== display) dotDesktop.style.display = display;
  if (dotMobile && dotMobile.style.display !== display) dotMobile.style.display = display;
}

// Show Custom Reusable Confirmation Overlay Modal
function showCustomConfirm(message, confirmBtnText, onConfirm, onCancel) {
  const overlay = document.createElement('div');
  overlay.className = 'custom-confirm-overlay';
  overlay.style.position = 'fixed';
  overlay.style.top = '0';
  overlay.style.left = '0';
  overlay.style.width = '100vw';
  overlay.style.height = '100vh';
  overlay.style.background = 'rgba(15, 23, 42, 0.6)';
  overlay.style.backdropFilter = 'blur(4px)';
  overlay.style.display = 'flex';
  overlay.style.alignItems = 'center';
  overlay.style.justifyContent = 'center';
  overlay.style.zIndex = '300000';
  overlay.style.opacity = '0';
  overlay.style.transition = 'opacity 0.2s ease-out';
  
  const box = document.createElement('div');
  box.style.background = 'var(--card-bg, #ffffff)';
  box.style.color = 'var(--text, #292929)';
  box.style.padding = '24px';
  box.style.borderRadius = '20px';
  box.style.boxShadow = '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)';
  box.style.maxWidth = '400px';
  box.style.width = 'calc(100% - 32px)';
  box.style.fontFamily = 'var(--font-firago)';
  box.style.textAlign = 'center';
  box.style.transform = 'scale(0.9)';
  box.style.transition = 'transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)';
  box.style.border = '1px solid var(--border)';
  
  const text = document.createElement('p');
  text.textContent = message;
  text.style.margin = '0 0 24px 0';
  text.style.fontSize = '0.92rem';
  text.style.lineHeight = '1.5';
  text.style.fontWeight = '600';
  
  const btnContainer = document.createElement('div');
  btnContainer.style.display = 'flex';
  btnContainer.style.gap = '12px';
  btnContainer.style.justifyContent = 'center';
  
  const btnConfirm = document.createElement('button');
  btnConfirm.textContent = confirmBtnText || (currentLanguage === 'ge' ? 'დიახ' : 'Yes');
  btnConfirm.style.flex = '1.2';
  btnConfirm.style.padding = '10px 16px';
  btnConfirm.style.border = 'none';
  btnConfirm.style.borderRadius = '12px';
  btnConfirm.style.background = '#22c55e';
  btnConfirm.style.color = 'white';
  btnConfirm.style.fontWeight = '700';
  btnConfirm.style.fontSize = '0.82rem';
  btnConfirm.style.cursor = 'pointer';
  btnConfirm.style.fontFamily = 'var(--font-firago)';
  
  const btnCancel = document.createElement('button');
  btnCancel.textContent = currentLanguage === 'ge' ? 'გაუქმება' : 'Cancel';
  btnCancel.style.flex = '1';
  btnCancel.style.padding = '10px 16px';
  btnCancel.style.border = '1.5px solid var(--border)';
  btnCancel.style.borderRadius = '12px';
  btnCancel.style.background = 'none';
  btnCancel.style.color = 'var(--text-light)';
  btnCancel.style.fontWeight = '600';
  btnCancel.style.fontSize = '0.82rem';
  btnCancel.style.cursor = 'pointer';
  btnCancel.style.fontFamily = 'var(--font-firago)';
  
  const closeConfirm = () => {
    overlay.style.opacity = '0';
    box.style.transform = 'scale(0.9)';
    setTimeout(() => overlay.remove(), 200);
  };
  
  btnConfirm.addEventListener('click', () => {
    closeConfirm();
    if (onConfirm) onConfirm();
  });
  
  btnCancel.addEventListener('click', () => {
    closeConfirm();
    if (onCancel) onCancel();
  });
  
  btnContainer.appendChild(btnCancel);
  btnContainer.appendChild(btnConfirm);
  box.appendChild(text);
  box.appendChild(btnContainer);
  overlay.appendChild(box);
  document.body.appendChild(overlay);
  
  setTimeout(() => {
    overlay.style.opacity = '1';
    box.style.transform = 'scale(1)';
  }, 10);
}

// Open Terms and Conditions Modal
function openTermsModal(e) {
  if (e) e.preventDefault();
  const modal = document.getElementById('terms-modal');
  if (!modal) return;
  
  const titleEl = document.getElementById('terms-modal-title');
  const bodyEl = document.getElementById('terms-modal-body');
  
  if (currentLanguage === 'ge') {
    titleEl.textContent = 'წესები და პირობები';
    bodyEl.innerHTML = `
      <div style="font-family: var(--font-firago); line-height: 1.6; color: var(--text);">
        <p style="margin-bottom: 12px; font-weight: 500;">კეთილი იყოს თქვენი მობრძანება Inclusive Hub Maps-ზე. რეგისტრაციით თქვენ ეთანხმებით შემდეგ წესებსა და პირობებს:</p>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">1. რეგისტრაცია და პროფილის სიზუსტე</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          მომხმარებელი ვალდებულია რეგისტრაციისას მიუთითოს ნამდვილი სახელი, მოქმედი ელფოსტა და ტელეფონის ნომერი. აღნიშნული მონაცემები გამოიყენება მოხალისეობრივი დახმარების კოორდინაციისა და უსაფრთხოების მიზნით. მომხმარებელს აქვს უფლება ატვირთოს პირადი პროფილის ფოტო (ავატარი), რომელიც უნდა იყოს ეთიკური და არღვევდეს სხვათა უფლებებს.
        </div>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">2. მეგზურის მომსახურება და ჩატის წესები</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          შშმ პირს უფლება აქვს მოითხოვოს მეგზური (სოციალური, ეტლის ან მხედველობის დახმარება) კონკრეტულ ლოკაციაზე, თარიღსა და დროში. მოთხოვნის დადასტურების შემდეგ მოხალისესა და შშმ პირს შორის აქტიურდება ონლაინ ჩატი და ზიარდება საკონტაქტო ნომრები. ჩატის მეშვეობით აკრძალულია ნებისმიერი სახის შეურაცხმყოფელი, სარეკლამო ან არათემატური შეტყობინებების გაგზავნა. მომხმარებლები აცნობიერებენ და ეთანხმებიან, რომ პლატფორმა წარმოადგენს მხოლოდ შუამავალს (აკავშირებს შშმ პირებსა და მოხალისეებს ონლაინ სივრცეში) და საიტის ადმინისტრაცია არ იღებს არანაირ პასუხისმგებლობას შეხვედრის დროს ან მის ფარგლებს გარეთ მომხდარ ნებისმიერ ფიზიკურ, მატერიალურ თუ მორალურ ზიანზე.
        </div>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">3. ელექტრონული შეტყობინებები და კავშირი</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          მომხმარებელი ადასტურებს, რომ დახმარების მოთხოვნის გაგზავნის, დადასტურების ან გაუქმების დროს სისტემა ავტომატურად აგზავნის ელექტრონულ წერილებს (Email Notifications) ორივე მხარის (შშმ პირისა და მოხალისის) მისამართებზე საჭირო კოორდინატებით, ინსტრუქციებითა და საკონტაქტო მონაცემებით.
        </div>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">4. AI სკანერი და მომხმარებლის მიერ ატვირთული კონტენტი</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          ბარიერების AI სკანერის გამოყენებით ატვირთული ფოტოები და კომენტარები ხდება პლატფორმის საჯარო მონაცემთა ბაზის ნაწილი სხვების დასახმარებლად. აკრძალულია ყალბი ფოტოების ან შეუსაბამო კომენტარების გაგზავნა. ადმინისტრაცია იტოვებს უფლებას წაშალოს ან დაარედაქტიროს ნებისმიერი მომხმარებლის მიერ ატვირთული ინფორმაცია.
        </div>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">5. შეფასების სისტემა</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          დახმარების დასრულების შემდეგ შშმ პირს შეუძლია შეაფასოს მოხალისე 1-დან 5 ვარსკვლავამდე და დაწეროს კომენტარი. შეფასება უნდა იყოს ობიექტური და კორექტული. დაუშვებელია პირადი შურისძიების ან ყალბი ნეგატიური რეპორტების შექმნა.
        </div>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">6. ადმინისტრაციის მონიტორინგი და ბლოკირება</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          პლატფორმის ადმინისტრაცია პატივს სცემს მომხმარებელთა კონფიდენციალურობას და არ კითხულობს ან აკონტროლებს პირად მიმოწერებს (ჩატებს). ჩატის შინაარსზე წვდომა ადმინისტრაციას შეიძლება ჰქონდეს მხოლოდ ოფიციალური საჩივრის, უსაფრთხოების დარღვევის ან დავის წარმოშობის შემთხვევაში. წესების ნებისმიერი დარღვევა, ყალბი ლოკაციების მითითება, მოხალისის არაკეთილსინდისიერი ქცევა ან შეურაცხყოფა გამოიწვევს ანგარიშის სამუდამო ბლოკირებას გაფრთხილების გარეშე.
        </div>
      </div>
    `;
  } else {
    titleEl.textContent = 'Terms and Conditions';
    bodyEl.innerHTML = `
      <div style="font-family: var(--font-firago); line-height: 1.6; color: var(--text);">
        <p style="margin-bottom: 12px; font-weight: 500;">Welcome to Inclusive Hub Maps. By registering, you agree to the following terms and conditions:</p>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">1. Registration & Profile Accuracy</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          Users are required to provide their true name, valid email, and contact phone number during registration. This information is critical for volunteer assistance coordination and user safety. Users may upload an ethical profile photo (avatar) that respects intellectual property and public norms.
        </div>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">2. Companion Guide Services & Chat Policy</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          Requesters (PWDs) can request volunteer guidance (social, wheelchair, or vision assistance) at specified locations, dates, and times. Upon confirmation, a live chat is enabled and phone numbers are shared. Abusive, commercial, or off-topic messages in the chat are strictly prohibited. Users acknowledge and agree that the platform acts solely as a facilitator (connecting PWDs and volunteers online) and the site administration bears no liability or responsibility for any physical, material, or moral damage occurring during or outside their in-person meetings.
        </div>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">3. Email Notifications & Communication</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          Users acknowledge and consent that the system sends automated transactional emails (notifications) to both the requester and the volunteer upon request creation, acceptance, or cancellation. These emails contain necessary contact details and meeting coordinates.
        </div>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">4. AI Scanner & User-Generated Content</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          Photos and comments uploaded through the AI accessibility scanner become part of the platform's public database to help others navigate. Submitting fake photos or inappropriate comments is forbidden. The administration reserves the right to moderate, edit, or delete any user contribution.
        </div>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">5. Rating & Feedback System</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          After assistance is complete, the requester can rate the volunteer (1-5 stars) and write a text review. Reviews must be honest and constructive. Defamation, personal vendettas, or fake negative reports are prohibited.
        </div>
        
        <div class="terms-section-title" style="font-weight: 700; color: var(--secondary); margin-top: 14px; margin-bottom: 4px; font-size: 0.95rem;">6. Monitoring & Account Termination</div>
        <div class="terms-section-desc" style="margin-bottom: 12px; font-size: 0.84rem; color: var(--text-light);">
          The platform administration respects user privacy and does not read or actively monitor private chat messages. The administration may only access chat logs in the event of an official complaint, safety report, or dispute resolution. Any violation of these rules, submission of fake locations, or volunteer misconduct will lead to immediate and permanent account suspension without prior notice.
        </div>
      </div>
    `;
  }
  
  modal.classList.add('active');
}

function closeTermsModal() {
  const modal = document.getElementById('terms-modal');
  if (modal) modal.classList.remove('active');
}

