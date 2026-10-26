// ==========================================
// DRAWER AI SCANNER HANDLERS (Vision AI)
// ==========================================

window.drawerScannerImageDataUrl = null;
window.drawerScannerBase64 = null;
window.drawerScannerFocus = 'ramp';

function setDrawerScannerFocus(btn, focusType) {
  window.drawerScannerFocus = focusType;
  const grid = document.getElementById('drawer-scanner-focus-section');
  if (grid) {
    grid.querySelectorAll('.drawer-chip-btn').forEach(b => b.classList.remove('active'));
  }
  if (btn) btn.classList.add('active');
}
window.setDrawerScannerFocus = setDrawerScannerFocus;

async function handleScannerUpload(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
    alert(isEn ? 'Please choose an image file (PNG, JPG, WebP).' : 'გთხოვთ აირჩიოთ ფოტოსურათი (PNG, JPG, WebP).');
    return;
  }

  try {
    const optimized = typeof optimizePlacePhoto === 'function' ? await optimizePlacePhoto(file) : file;
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Photo could not be opened'));
      reader.readAsDataURL(optimized);
    });
    window.drawerScannerImageDataUrl = dataUrl;
    window.drawerScannerBase64 = dataUrl.split(',')[1];

    const dropzone = document.getElementById('drawer-scanner-dropzone');
    const previewBox = document.getElementById('drawer-scanner-preview-box');
    const previewImg = document.getElementById('drawer-scanner-preview-img');
    const btnLabel = document.getElementById('drawer-scanner-btn-label');
    const resultCard = document.getElementById('drawer-scanner-result');

    if (dropzone) dropzone.style.display = 'none';
    if (previewBox) previewBox.style.display = 'block';
    if (previewImg) previewImg.src = dataUrl;
    if (resultCard) resultCard.style.display = 'none';

    if (btnLabel) {
      const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
      btnLabel.textContent = isEn ? 'Start AI Scan' : 'სკანირების დაწყება';
    }

    // Scroll smoothly to start button
    const btnRow = document.querySelector('.drawer-scanner-btn-row');
    if (btnRow) {
      btnRow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  } catch (error) {
    const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
    alert(isEn ? 'Could not prepare this photo. Choose a smaller image.' : 'ფოტო ვერ მომზადდა. აირჩიეთ უფრო პატარა სურათი.');
  }
}
window.handleScannerUpload = handleScannerUpload;

function triggerDrawerScannerScan() {
  if (!window.drawerScannerBase64) {
    // If no photo chosen yet, open file picker
    const fileInput = document.getElementById('drawer-scanner-file-input');
    if (fileInput) fileInput.click();
    return;
  }
  runDrawerScannerAnalysis();
}
window.triggerDrawerScannerScan = triggerDrawerScannerScan;

async function runDrawerScannerAnalysis() {
  if (!window.drawerScannerBase64) return;

  const loading = document.getElementById('drawer-scanner-loading');
  const resultCard = document.getElementById('drawer-scanner-result');
  const startBtn = document.getElementById('drawer-scanner-start-btn');
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  if (loading) loading.style.display = 'block';
  if (resultCard) resultCard.style.display = 'none';
  if (startBtn) {
    startBtn.disabled = true;
    startBtn.querySelector('span:last-child').textContent = isEn ? 'Analyzing...' : 'მიმდინარეობს ანალიზი...';
  }

  // Scroll to loading indicator
  if (loading) loading.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  const focusType = window.drawerScannerFocus || 'ramp';
  const prompt = `You are an expert accessibility vision AI for persons with disabilities (wheelchair users, visually impaired, elders).
Analyze this uploaded photo of a building entrance, ramp, sidewalk, restroom, or urban location in Georgia (Tbilisi).
Pay special attention to focus: ${focusType}.
Check slope steepness, steps, handrails, door clearances, obstacles, tactile paving.

Return ONLY a valid JSON object matching this structure (no markdown, no backticks, just raw JSON):
{
  "ai_title": "Concise descriptive title in Georgian (e.g. 'ადაპტირებული პანდუსი და ფართო შესასვლელი' or 'მაღაზიის შესასვლელი 2 საფეხურით')",
  "ai_title_en": "Concise descriptive title in English",
  "ai_address": "General location or venue description in Georgian",
  "ai_address_en": "General location or venue description in English",
  "ai_status": "accessible" | "partially_accessible" | "inaccessible",
  "ai_analysis": "Detailed, friendly, and helpful assessment in Georgian (2-3 clear sentences explaining ramp incline, doorway, steps, or difficulties for wheelchairs/blind visitors).",
  "ai_analysis_en": "Detailed, friendly, and helpful assessment in English (2-3 clear sentences).",
  "ai_features": ["ramp", "toilet", "parking", "braille"] (only list features clearly present or supported in the image)
}`;

  try {

    const res = await fetch("ai_proxy.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt + (window.siteConfig?.managed_ai?.scanner_instructions ? '\nAdditional administrator instructions: ' + window.siteConfig.managed_ai.scanner_instructions : '') },
              {
                inlineData: {
                  mimeType: "image/jpeg",
                  data: window.drawerScannerBase64
                }
              }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: "application/json"
        }
      })
    });

    if (!res.ok) throw new Error("Gemini API error status: " + res.status);

    const data = await res.json();
    const parts = data.candidates?.[0]?.content?.parts || [];
    let responseText = '';
    for (const p of parts) {
      if (p.text && !p.thought) responseText += p.text;
    }
    if (!responseText && parts.length > 0) {
      responseText = parts[parts.length - 1].text || '';
    }

    const parsed = (typeof extractJson === 'function') ? extractJson(responseText) : JSON.parse(responseText.replace(/```json/gi, '').replace(/```/g, '').trim());

    if (loading) loading.style.display = 'none';
    if (startBtn) {
      startBtn.disabled = false;
      startBtn.querySelector('span:last-child').textContent = isEn ? 'Start AI Scan' : 'სკანირების დაწყება';
    }

    window.currentScanData = {
      ...parsed,
      photo: window.drawerScannerImageDataUrl
    };

    renderDrawerScannerResult(parsed);

  } catch (err) {
    console.error("Drawer scanner analysis failed:", err);
    if (loading) loading.style.display = 'none';
    if (startBtn) {
      startBtn.disabled = false;
      startBtn.querySelector('span:last-child').textContent = isEn ? 'Start AI Scan' : 'სკანირების დაწყება';
    }
    alert(isEn ? ("Scan failed: " + err.message) : ("ანალიზი ვერ მოხერხდა: " + err.message));
  }
}
window.runDrawerScannerAnalysis = runDrawerScannerAnalysis;

function renderDrawerScannerResult(data) {
  const resultCard = document.getElementById('drawer-scanner-result');
  const badge = document.getElementById('drawer-scanner-status-badge');
  const badgeIcon = document.getElementById('drawer-scanner-status-icon');
  const badgeText = document.getElementById('drawer-scanner-status-text');
  const titleEl = document.getElementById('drawer-scanner-result-title');
  const addrEl = document.getElementById('drawer-scanner-result-addr');
  const analysisEl = document.getElementById('drawer-scanner-result-analysis');
  const featList = document.getElementById('drawer-scanner-features-list');
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  if (!resultCard) return;

  const status = data.ai_status || 'partially_accessible';
  badge.className = 'drawer-scanner-status-badge ' + status;

  if (status === 'accessible') {
    badgeIcon.textContent = 'check_circle';
    badgeText.textContent = isEn ? 'Fully Accessible' : 'სრულად ადაპტირებულია';
  } else if (status === 'partially_accessible') {
    badgeIcon.textContent = 'warning';
    badgeText.textContent = isEn ? 'Partially Accessible' : 'ნაწილობრივ ადაპტირებულია';
  } else {
    badgeIcon.textContent = 'cancel';
    badgeText.textContent = isEn ? 'Inaccessible / Barriers' : 'არაადაპტირებულია / ბარიერი';
  }

  if (titleEl) {
    titleEl.textContent = isEn ? (data.ai_title_en || data.ai_title) : (data.ai_title || data.ai_title_en || 'შემოწმებული ობიექტი');
  }
  if (addrEl) {
    addrEl.textContent = isEn ? (data.ai_address_en || data.ai_address || '') : (data.ai_address || data.ai_address_en || '');
  }
  if (analysisEl) {
    analysisEl.textContent = isEn ? (data.ai_analysis_en || data.ai_analysis) : (data.ai_analysis || data.ai_analysis_en);
  }

  // Features
  if (featList) {
    featList.innerHTML = '';
    const feats = Array.isArray(data.ai_features) ? data.ai_features : [];
    const featIcons = {
      ramp: { icon: 'accessible', nameGe: 'პანდუსი', nameEn: 'Ramp' },
      toilet: { icon: 'wc', nameGe: 'საპირფარეშო', nameEn: 'Restroom' },
      parking: { icon: 'local_parking', nameGe: 'შშმ პარკინგი', nameEn: 'Parking' },
      braille: { icon: 'route', nameGe: 'ტაქტილური / ბრაილი', nameEn: 'Tactile / Braille' }
    };

    feats.forEach(f => {
      const info = featIcons[f];
      if (info) {
        const pill = document.createElement('span');
        pill.className = 'drawer-scanner-feature-pill';
        pill.innerHTML = `${accessibilityIcon(f, 16)} <span>${isEn ? info.nameEn : info.nameGe}</span>`;
        featList.appendChild(pill);
      }
    });

    if (feats.length === 0 && status === 'inaccessible') {
      const pill = document.createElement('span');
      pill.className = 'drawer-scanner-feature-pill';
      pill.innerHTML = `<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 14px; color: #ef4444;">error</span> <span>${isEn ? 'No adaptations detected' : 'ადაპტაცია ვერ დაფიქსირდა'}</span>`;
      featList.appendChild(pill);
    }
  }

  resultCard.style.display = 'block';
  resultCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
window.renderDrawerScannerResult = renderDrawerScannerResult;

function resetDrawerScanner() {
  window.drawerScannerImageDataUrl = null;
  window.drawerScannerBase64 = null;

  const input = document.getElementById('drawer-scanner-file-input');
  if (input) input.value = '';

  const dropzone = document.getElementById('drawer-scanner-dropzone');
  const previewBox = document.getElementById('drawer-scanner-preview-box');
  const resultCard = document.getElementById('drawer-scanner-result');
  const loading = document.getElementById('drawer-scanner-loading');
  const btnLabel = document.getElementById('drawer-scanner-btn-label');
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

  if (dropzone) dropzone.style.display = 'block';
  if (previewBox) previewBox.style.display = 'none';
  if (resultCard) resultCard.style.display = 'none';
  if (loading) loading.style.display = 'none';
  if (btnLabel) btnLabel.textContent = isEn ? 'Start AI Scan' : 'სკანირების დაწყება';
}
window.resetDrawerScanner = resetDrawerScanner;

function reportBarrierFromDrawerScan() {
  if (typeof openBarrierReportModal === 'function') {
    openBarrierReportModal();

    // 1. Auto-transfer photo from scanner
    const photoToUse = window.drawerScannerImageDataUrl || (window.drawerScannerBase64 ? `data:image/jpeg;base64,${window.drawerScannerBase64}` : '');
    if (photoToUse) {
      barrierPhotoBase64 = photoToUse;
      const preview = document.getElementById('barrier-photo-preview');
      const container = document.getElementById('barrier-photo-preview-container');
      const label = document.getElementById('txt-barrier-photo-label');
      const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

      if (preview) preview.src = photoToUse;
      if (container) container.style.display = 'block';
      if (label) label.textContent = isEn ? 'Photo attached from scanner ✓' : 'ფოტო მიმაგრებულია სკანერიდან ✓';
    }

    // 2. Populate comment, address, category, and severity from AI assessment
    const commentInput = document.getElementById('barrier-comment');
    const addrInput = document.getElementById('barrier-address');
    const categorySelect = document.getElementById('barrier-category');
    const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';

    if (window.currentScanData) {
      if (commentInput) {
        const prefix = isEn ? '[AI Assessment]' : '[AI შეფასება]';
        const title = window.currentScanData.ai_title || '';
        const analysis = window.currentScanData.ai_analysis || '';
        commentInput.value = `${prefix}: ${title}${analysis ? ' - ' + analysis : ''}`;
      }
      if (addrInput && window.currentScanData.ai_address) {
        addrInput.value = window.currentScanData.ai_address;
      }
      if (categorySelect && window.currentScanData.ai_category) {
        const aiCat = window.currentScanData.ai_category.toLowerCase();
        for (let opt of categorySelect.options) {
          if (opt.value.toLowerCase() === aiCat || aiCat.includes(opt.value.toLowerCase())) {
            categorySelect.value = opt.value;
            break;
          }
        }
      }
      if (window.currentScanData.ai_status === 'red') {
        const critRadio = document.querySelector('input[name="barrier-severity"][value="critical"]');
        if (critRadio) critRadio.checked = true;
      } else {
        const warnRadio = document.querySelector('input[name="barrier-severity"][value="warning"]');
        if (warnRadio) warnRadio.checked = true;
      }
    }
  }
}
window.reportBarrierFromDrawerScan = reportBarrierFromDrawerScan;
