let scannerStream = null;

async function openAiScanner() {
  aiRecommendedPlaceIds = null;
  renderPlaces();

  const modal = document.getElementById('scanner-modal');
  if (!modal) return;
  modal.classList.add('active');
  const cameraError = document.getElementById('scanner-camera-error');
  if (cameraError) cameraError.style.display = 'none';
  
  document.getElementById('scanner-video').style.display = 'block';
  document.getElementById('scanner-photo-preview').style.display = 'none';
  document.getElementById('scanner-btn-capture').style.display = 'none';
  document.getElementById('scanner-btn-retake').style.display = 'none';
  document.getElementById('scanner-btn-analyze').style.display = 'none';
  document.getElementById('scanner-loading').style.display = 'none';
  document.getElementById('scanner-result').style.display = 'none';
  document.getElementById('scanner-user-comment').value = '';
  document.getElementById('scanner-user-address').value = '';
  
  try {
    try {
      scannerStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
    } catch (e1) {
      scannerStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false
      });
    }
    const video = document.getElementById('scanner-video');
    video.srcObject = scannerStream;
    document.getElementById('scanner-btn-capture').style.display = 'inline-flex';
  } catch (err) {
    console.error("Camera access failed:", err);
    if (cameraError) {
      document.getElementById('scanner-camera-error-text').textContent = currentLanguage === 'ge'
        ? 'კამერა ვერ ჩაირთო. ბრაუზერში დაუშვით კამერის გამოყენება და ხელახლა სცადეთ.'
        : 'The camera could not start. Allow camera access in your browser and try again.';
      cameraError.style.display = 'block';
    }
  }
}

function closeAiScanner() {
  const modal = document.getElementById('scanner-modal');
  if (modal) modal.classList.remove('active');
  
  if (scannerStream) {
    scannerStream.getTracks().forEach(track => track.stop());
    scannerStream = null;
  }
}

function captureScannerPhoto() {
  const video = document.getElementById('scanner-video');
  const canvas = document.getElementById('scanner-canvas');
  const preview = document.getElementById('scanner-photo-preview');
  if (!video || !canvas || !preview) return;
  
  const scale = Math.min(1, 1600 / Math.max(video.videoWidth, video.videoHeight));
  canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
  canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
  
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  
  if (scannerStream) {
    scannerStream.getTracks().forEach(track => track.stop());
    scannerStream = null;
  }
  
  const photoUrl = canvas.toDataURL('image/jpeg', 0.8);
  preview.src = photoUrl;
  
  video.style.display = 'none';
  preview.style.display = 'block';
  
  document.getElementById('scanner-btn-capture').style.display = 'none';
  document.getElementById('scanner-btn-retake').style.display = 'inline-flex';
  document.getElementById('scanner-btn-analyze').style.display = 'inline-flex';
}

function retakeScannerPhoto() {
  openAiScanner();
}

async function analyzeScannerPhoto() {
  if (!window.imvConfirmAIProvider?.()) return;
  document.getElementById('scanner-btn-retake').style.display = 'none';
  document.getElementById('scanner-btn-analyze').style.display = 'none';
  
  const loading = document.getElementById('scanner-loading');
  loading.style.display = 'block';
  
  const canvas = document.getElementById('scanner-canvas');
  const base64Data = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
  
  const prompt = `Analyze this building entrance image for accessibility features and barriers.
Return ONLY a valid JSON object matching the following structure:
{
  "ai_title": "Estimated name of the place or entrance type (in Georgian, e.g. 'PSP აფთიაქი' or 'მაღაზიის შესასვლელი')",
  "ai_title_en": "Estimated name of the place in English",
  "ai_address": "Estimated address or description in Georgian (e.g. 'პეკინის ქუჩა')",
  "ai_address_en": "Estimated address or description in English",
  "ai_status": "accessible" | "partially_accessible" | "inaccessible",
  "ai_analysis": "Detailed, friendly description of the entrance accessibility (in Georgian, e.g. 'შესასვლელთან არის 2 საფეხური, მაგრამ მარცხნივ მოწყობილია პანდუსი. კარი ფართოა...')",
  "ai_analysis_en": "Detailed, friendly description of the entrance accessibility in English",
  "ai_features": ["ramp", "toilet", "parking", "braille"]
}
Ensure the entire output is valid JSON, containing no other text or explanation.`;

  try {

    const res = await fetch("ai_proxy.php", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: "image/jpeg",
                  data: base64Data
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
    
    if (!res.ok) throw new Error("Gemini API returned error: " + res.status);
    
    const data = await res.json();
    const parts = data.candidates?.[0]?.content?.parts || [];
    let responseText = '';
    for (const p of parts) {
      if (p.text && !p.thought) {
        responseText += p.text;
      }
    }
    if (!responseText && parts.length > 0) {
      responseText = parts[parts.length - 1].text || '';
    }
    
    const parsed = extractJson(responseText);
    
    loading.style.display = 'none';
    
    window.currentScanData = {
      ...parsed,
      photo: canvas.toDataURL('image/jpeg', 0.8)
    };
    
    showScannerResult(parsed);
    
  } catch (err) {
    console.error("Analysis failed:", err);
    loading.style.display = 'none';
    alert(currentLanguage === 'ge' 
      ? "ანალიზი ვერ მოხერხდა: " + err.message 
      : "Analysis failed: " + err.message);
    document.getElementById('scanner-btn-retake').style.display = 'inline-flex';
    document.getElementById('scanner-btn-analyze').style.display = 'inline-flex';
  }
}

function extractJson(str) {
  if (!str) throw new Error("Empty response from AI");
  try {
    return JSON.parse(str);
  } catch (e) {
    const cleanStr = str.replace(/```json/gi, '').replace(/```/g, '').trim();
    try {
      return JSON.parse(cleanStr);
    } catch (e2) {
      const match = cleanStr.match(/\{[\s\S]*\}/);
      if (match) {
        return JSON.parse(match[0]);
      }
      throw new Error("Invalid JSON structure in AI response");
    }
  }
}

function showScannerResult(data) {
  const resultCard = document.getElementById('scanner-result');
  const badge = document.getElementById('scanner-result-badge');
  const text = document.getElementById('scanner-result-text');
  
  resultCard.style.display = 'block';
  
  const status = ['accessible', 'partially_accessible', 'inaccessible'].includes(data.ai_status)
    ? data.ai_status : 'inaccessible';
  badge.className = 'scanner-status-badge ' + status;
  
  if (status === 'accessible') {
    badge.textContent = currentLanguage === 'ge' ? 'ხელმისაწვდომია' : 'Accessible';
  } else if (status === 'partially_accessible') {
    badge.textContent = currentLanguage === 'ge' ? 'ნაწილობრივ ხელმისაწვდომია' : 'Partially Accessible';
  } else {
    badge.textContent = currentLanguage === 'ge' ? 'არაადაპტირებულია' : 'Inaccessible';
  }
  
  const title = currentLanguage === 'ge' ? data.ai_title : (data.ai_title_en || data.ai_title);
  const analysis = currentLanguage === 'ge' ? data.ai_analysis : (data.ai_analysis_en || data.ai_analysis);
  const address = currentLanguage === 'ge' ? data.ai_address : (data.ai_address_en || data.ai_address);
  
  const titleElement = document.createElement('strong');
  titleElement.textContent = title ?? '';
  const addressElement = document.createElement('small');
  addressElement.textContent = address ?? '';
  text.replaceChildren(titleElement, document.createElement('br'), addressElement,
    document.createElement('br'), document.createElement('br'), analysis ?? '');
}

async function submitScannerReport() {
  if (!window.currentScanData) return;
  
  const submitBtn = document.getElementById('scanner-btn-submit');
  const originalText = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.innerHTML = currentLanguage === 'ge' ? 'იგზავნება...' : 'Sending...';
  
  const userComment = document.getElementById('scanner-user-comment').value.trim();
  const userAddress = document.getElementById('scanner-user-address').value.trim();
  
  let lat = 41.7151;
  let lng = 44.7871;
  
  if (userLocation) {
    lat = userLocation.lat;
    lng = userLocation.lng;
  }
  
  const payload = {
    photo: window.currentScanData.photo,
    ai_title: window.currentScanData.ai_title,
    ai_category: window.currentScanData.ai_status === 'accessible' ? 'Accessible' : 'Inaccessible',
    ai_status: window.currentScanData.ai_status,
    ai_analysis: window.currentScanData.ai_analysis,
    ai_features: window.currentScanData.ai_features,
    user_address: userAddress || window.currentScanData.ai_address,
    user_comment: userComment,
    lat: lat,
    lng: lng
  };
  
  try {
    const res = await fetch("submit_scan.php", {
      method: "POST",
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    
    const data = await res.json();
    if (data.success) {
      alert(currentLanguage === 'ge'
        ? "ბარიერის რეპორტი წარმატებით გაეგზავნა ადმინისტრატორს შესამოწმებლად! მადლობა წვლილისთვის."
        : "Report successfully sent to administrator! Thank you for your contribution.");
      closeAiScanner();
    } else {
      throw new Error(data.error);
    }
  } catch (err) {
    console.error("Submission failed:", err);
    alert(currentLanguage === 'ge'
      ? "გაგზავნა ვერ მოხერხდა: " + err.message
      : "Submission failed: " + err.message);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = originalText;
  }
}

