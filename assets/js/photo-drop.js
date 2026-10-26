(() => {
  const en = document.documentElement.lang === 'en';
  const text = (ka, english) => en ? english : ka;
  function enhance(input) {
    if (input.name === 'project_photo' && !input.accept) input.accept = 'image/jpeg,image/png,image/webp';
    if (input.dataset.photoDrop || !/image/.test(input.accept)) return;
    if (input.closest('.biz-dropzone, .cp-photo-dropzone') || input.id.startsWith('review-photo-')) return;
    const hidden = input.hidden || input.style.display === 'none';
    let zone;
    if (hidden) {
      zone = input.closest('label') || input.parentElement;
      // Keep camera/chat controls compact and preserve their existing click handlers.
      if (!zone || zone === document.body) return;
    } else {
      zone = document.createElement('div');
      zone.className = 'photo-drop-zone';
      input.before(zone); zone.append(input);
      const hint = document.createElement('span');
      hint.textContent = input.multiple ? text('ჩააგდეთ ფოტოები ან აირჩიეთ რამდენიმე ერთად', 'Drop photos or select several at once') : text('ჩააგდეთ ფოტო ან აირჩიეთ ფაილი', 'Drop a photo or choose a file');
      zone.append(hint);
      const status = document.createElement('small'); status.setAttribute('role', 'status'); zone.append(status);
      input.addEventListener('change', () => { status.textContent = [...input.files].map(f => f.name).join(', '); });
    }
    input.dataset.photoDrop = '1';
    zone.addEventListener('dragover', event => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); event.stopPropagation(); zone.classList.add('photo-drop-active'); } });
    zone.addEventListener('dragleave', event => { if (!zone.contains(event.relatedTarget)) zone.classList.remove('photo-drop-active'); });
    zone.addEventListener('drop', event => {
      event.preventDefault(); event.stopPropagation(); zone.classList.remove('photo-drop-active');
      const files = [...event.dataTransfer.files];
      if (!files.length) return;
      if (files.some(f => !f.type.startsWith('image/')) || (!input.multiple && files.length > 1)) {
        alert(text('აირჩიეთ მხოლოდ ფოტოები. ერთფოტოიან ველში ჩააგდეთ ერთი ფოტო.', 'Choose images only. Drop one image in a single-photo field.')); return;
      }
      const transfer = new DataTransfer(); files.forEach(f => transfer.items.add(f)); input.files = transfer.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }
  const scan = () => document.querySelectorAll('input[type=file]').forEach(enhance);
  scan(); new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
})();
