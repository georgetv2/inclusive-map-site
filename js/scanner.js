let scannerStream = null;

async function openAiScanner() {
  aiRecommendedPlaceIds = null;
  renderPlaces();

  const modal = document.getElementById('scanner-modal');
  if (!modal) return;
  modal.classList.add('active');
  
  document.getElementById('scanner-video').style.display = 'block';
  document.getElementById('scanner-photo-preview').style.display = 'none';
  document.getElementById('scanner-btn-capture').style.display = 'inline-flex';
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
  } catch (err) {
    console.error("Camera access failed:", err);
    alert(currentLanguage === 'ge' 
      ? "კამერასთან დაკავშირება ვერ მოხერხდა. გთხოვთ ბრაუზერში დაუშვათ კამერის გამოყენება."
      : "Could not access the camera. Please grant camera permissions in your browser.");
    closeAiScanner();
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
  
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  
  if (scannerStream) {
    scannerStream.getTracks().forEach(track => track.stop());
    scannerStream = null;
  }
  
  const photoUrl = canvas.toDataURL('image/jpeg', 0.85);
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
  document.getElementById('scanner-btn-retake').style.display = 'none';
  document.getElementById('scanner-btn-analyze').style.display = 'none';
  
  const loading = document.getElementById('scanner-loading');
  loading.style.display = 'block';
  
  const canvas = document.getElementById('scanner-canvas');
  const base64Data = canvas.toDataURL('image/jpeg', 0.85).split(',')[1];
  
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
    const userApiKey = localStorage.getItem('user_gemini_api_key') || "CONFIGURE_SERVER_SIDE_API_KEY";
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${userApiKey}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt + (window.siteConfig?.managed_ai?.scanner_instructions ? '\nAdditional administrator instructions: ' + window.siteConfig.managed_ai.scanner_instructions : '') },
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
      photo: canvas.toDataURL('image/jpeg', 0.85)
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
  
  const status = data.ai_status;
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
  
  text.innerHTML = `<strong>${title}</strong><br><small>${address}</small><br><br>${analysis}`;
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

// Bottom Sheet / Popover menu selector controller
function toggleScannerMenu(event) {
  const overlay = document.getElementById('scanner-menu-overlay');
  const menu = document.getElementById('scanner-selector-menu');
  if (!overlay || !menu) return;
  
  // Close menu if already open
  if (overlay.classList.contains('active')) {
    closeScannerMenu();
    return;
  }

  // Update translation texts
  const optScanner = menu.querySelector('.txt-opt-scanner');
  const optAr = menu.querySelector('.txt-opt-ar');
  const optDescriber = menu.querySelector('.txt-opt-describer');
  const optCopilot = menu.querySelector('.txt-opt-copilot');
  const optBarrier = menu.querySelector('.txt-opt-barrier');
  
  const optScannerDesc = menu.querySelector('.txt-opt-scanner-desc');
  const optArDesc = menu.querySelector('.txt-opt-ar-desc');
  const optDescriberDesc = menu.querySelector('.txt-opt-describer-desc');
  const optCopilotDesc = menu.querySelector('.txt-opt-copilot-desc');
  const optBarrierDesc = menu.querySelector('.txt-opt-barrier-desc');
  
  const menuTitle = document.getElementById('txt-scanner-menu-title');
  
  if (menuTitle) menuTitle.textContent = currentLanguage === 'ge' ? 'სკანერის რეჟიმები' : 'Scanner Modes';
  
  if (optScanner) optScanner.textContent = currentLanguage === 'ge' ? 'AI სკანერი' : 'AI Scanner';
  if (optScannerDesc) optScannerDesc.textContent = currentLanguage === 'ge' ? 'ბარიერების ავტომატური ამოცნობა და ანალიზი რეალურ დროში კამერით' : 'Automatic real-time detection and analysis of obstacles via camera';
  
  if (optAr) optAr.textContent = currentLanguage === 'ge' ? 'Live AR ხედი' : 'Live AR View';
  if (optArDesc) optArDesc.textContent = currentLanguage === 'ge' ? 'გარემოში არსებული ბარიერების და მარშრუტების დანახვა კამერაში' : 'View nearby barriers and paths overlayed on live camera';

  if (optDescriber) optDescriber.textContent = currentLanguage === 'ge' ? 'გარემოს აღწერა (AI)' : 'Describe Environment (AI)';
  if (optDescriberDesc) optDescriberDesc.textContent = currentLanguage === 'ge' ? 'უსაფრთხო გადაადგილებისთვის გარემოს ხმოვანი აღწერის მიღება ხელოვნური ინტელექტისგან' : 'Get spoken descriptions of your surroundings to navigate safely';

  if (optCopilot) optCopilot.textContent = currentLanguage === 'ge' ? 'AI მეგზური (რეალურ დროში)' : 'AI Copilot (Real-Time)';
  if (optCopilotDesc) optCopilotDesc.textContent = currentLanguage === 'ge' ? 'რეალურ დროში ხმოვანი ნავიგაცია და დაბრკოლებების გაფრთხილება კამერით' : 'Real-time spoken navigation and obstacle warnings via camera';
  
  if (optBarrier) optBarrier.textContent = currentLanguage === 'ge' ? 'შეატყობინე ბარიერი' : 'Report Barrier';
  if (optBarrierDesc) optBarrierDesc.textContent = currentLanguage === 'ge' ? 'რუკაზე წერტილის არჩევა და ფიზიკური ბარიერის ხელით მონიშვნა' : 'Tap on the map to manually pin and describe a physical obstacle';

  overlay.style.display = 'block';

  if (window.innerWidth <= 768) {
    // On mobile, let CSS bottom-sheet styling position it
    menu.style.left = '';
    menu.style.top = '';
    menu.style.transform = '';
  } else {
    // Calculate position based on the trigger element (desktop popover positioning)
    const trigger = event.currentTarget || document.getElementById('btn-ai-scanner');
    const rect = trigger ? trigger.getBoundingClientRect() : { left: window.innerWidth - 100, top: window.innerHeight - 100, width: 60, height: 60 };
    
    const menuWidth = 340;
    const menuHeight = 260; // Approximate height for descriptive blocks
    
    let left = rect.left + rect.width / 2 - menuWidth / 2;
    let top = rect.top - menuHeight - 10; // 10px above the trigger
    
    // Ensure it doesn't go offscreen horizontally
    if (left < 10) left = 10;
    if (left + menuWidth > window.innerWidth - 10) {
      left = window.innerWidth - menuWidth - 10;
    }
    
    // Handle case where trigger is at the top of the screen (e.g. on desktop)
    if (top < 10) {
      top = (rect.bottom || 0) + 10;
    }
    
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
  }
  
  // Trigger animation using active class
  setTimeout(() => {
    overlay.classList.add('active');
    menu.classList.add('active');
  }, 10);
}

function closeScannerMenu() {
  const overlay = document.getElementById('scanner-menu-overlay');
  const menu = document.getElementById('scanner-selector-menu');
  if (!overlay || !menu || !overlay.classList.contains('active')) return;
  
  overlay.classList.remove('active');
  menu.classList.remove('active');
  
  setTimeout(() => {
    // If not reopened during transition, hide it completely
    if (!overlay.classList.contains('active')) {
      overlay.style.display = 'none';
    }
  }, 280);
}

function triggerScannerOption(option) {
  closeScannerMenu();
  if (option === 'scanner') {
    openAiScanner();
  } else if (option === 'ar') {
    openArView();
  } else if (option === 'describer') {
    openVoiceDescriber();
  } else if (option === 'barrier') {
    startBarrierLocationSelection();
  }
}

// Voice-to-Text Commentary Assistant for Report Modal
let speechRecognitionInstance = null;
let isRecordingVoice = false;

function toggleVoiceInput() {
  const btn = document.getElementById('btn-barrier-voice');
  const commentInput = document.getElementById('barrier-comment');
  const statusContainer = document.getElementById('voice-recording-status');
  const statusText = document.getElementById('txt-recording-status');
  if (!btn || !commentInput) return;

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    alert(currentLanguage === 'ge' ? 'სამწუხაროდ, თქვენს ბრაუზერს არ აქვს ხმოვანი შეყვანის მხარდაჭერა.' : 'Sorry, speech recognition is not supported in your browser.');
    return;
  }

  if (isRecordingVoice) {
    stopVoiceRecording();
    return;
  }

  try {
    if (!speechRecognitionInstance) {
      speechRecognitionInstance = new SpeechRecognition();
      speechRecognitionInstance.continuous = false;
      speechRecognitionInstance.lang = currentLanguage === 'ge' ? 'ka-GE' : 'en-US';
      speechRecognitionInstance.interimResults = false;

      speechRecognitionInstance.onstart = () => {
        isRecordingVoice = true;
        btn.classList.add('recording');
        if (statusContainer) statusContainer.style.display = 'flex';
        if (statusText) statusText.textContent = currentLanguage === 'ge' ? 'გადმოცემული ხმის ამოცნობა... ისაუბრეთ' : 'Recognizing voice... Speak now';
      };

      speechRecognitionInstance.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          const currentVal = commentInput.value.trim();
          commentInput.value = currentVal ? currentVal + ' ' + transcript : transcript;
          commentInput.dispatchEvent(new Event('input'));
        }
      };

      speechRecognitionInstance.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        if (statusText) {
          if (event.error === 'no-speech') {
            statusText.textContent = currentLanguage === 'ge' ? 'ხმა არ ისმის, სცადეთ თავიდან' : 'No speech detected, try again';
          } else {
            statusText.textContent = currentLanguage === 'ge' ? 'მოხდა შეცდომა' : 'Error occurred: ' + event.error;
          }
        }
        setTimeout(stopVoiceRecording, 2000);
      };

      speechRecognitionInstance.onend = () => {
        stopVoiceRecording();
      };
    } else {
      speechRecognitionInstance.lang = currentLanguage === 'ge' ? 'ka-GE' : 'en-US';
    }

    speechRecognitionInstance.start();

  } catch (err) {
    console.error('Failed to start speech recognition:', err);
    stopVoiceRecording();
  }
}

function stopVoiceRecording() {
  isRecordingVoice = false;
  const btn = document.getElementById('btn-barrier-voice');
  const statusContainer = document.getElementById('voice-recording-status');
  if (btn) btn.classList.remove('recording');
  if (statusContainer) statusContainer.style.display = 'none';
  if (speechRecognitionInstance) {
    try {
      speechRecognitionInstance.stop();
    } catch (e) {}
  }
}

// AI Environment Voice Describer Controller
let describerStream = null;
let describerLastDescription = "";

function openVoiceDescriber() {
  const modal = document.getElementById('voice-describer-modal');
  if (!modal) return;

  // Translate modal texts dynamically
  document.getElementById('txt-describer-title').textContent = currentLanguage === 'ge' ? 'AI გარემოს აღმწერი' : 'AI Environment Describer';
  document.getElementById('txt-describer-btn').textContent = currentLanguage === 'ge' ? 'გადაღება და გარემოს აღწერა' : 'Capture and Describe';
  document.getElementById('txt-describer-loading').textContent = currentLanguage === 'ge' ? 'ხელოვნური ინტელექტი აანალიზებს გარემოს...' : 'AI is analyzing your surroundings...';
  document.getElementById('txt-describer-play').textContent = currentLanguage === 'ge' ? 'მოსმენა' : 'Listen';
  document.getElementById('txt-describer-again').textContent = currentLanguage === 'ge' ? 'თავიდან' : 'Retake';

  modal.classList.add('active');
  resetDescriberCamera();
}

function closeVoiceDescriber() {
  const modal = document.getElementById('voice-describer-modal');
  if (modal) {
    modal.classList.remove('active');
  }
  
  // Stop native speech synthesis
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }

  // Stop camera stream
  if (describerStream) {
    describerStream.getTracks().forEach(track => track.stop());
    describerStream = null;
  }
}

async function resetDescriberCamera() {
  // Hide preview and result, show video
  const preview = document.getElementById('describer-photo-preview');
  const resultCard = document.getElementById('describer-result');
  const loading = document.getElementById('describer-loading');
  if (preview) preview.style.display = 'none';
  if (resultCard) resultCard.style.display = 'none';
  if (loading) loading.style.display = 'none';
  
  const video = document.getElementById('describer-video');
  if (video) video.style.display = 'block';
  const captureBtn = document.getElementById('describer-btn-capture');
  if (captureBtn) captureBtn.style.display = 'flex';

  // Stop old stream
  if (describerStream) {
    describerStream.getTracks().forEach(track => track.stop());
  }

  try {
    try {
      describerStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
    } catch (e1) {
      describerStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false
      });
    }
    if (video) video.srcObject = describerStream;
  } catch (err) {
    console.error('Failed to access camera for environment describer:', err);
    alert(currentLanguage === 'ge' ? 'კამერასთან წვდომა ვერ მოხერხდა. გთხოვთ ბრაუზერში დაუშვათ კამერა.' : 'Failed to access camera. Please allow camera in browser.');
  }
}

function captureDescriberPhoto() {
  const video = document.getElementById('describer-video');
  const canvas = document.getElementById('describer-canvas');
  const preview = document.getElementById('describer-photo-preview');
  if (!video || !canvas || !preview) return;

  const width = video.videoWidth || 640;
  const height = video.videoHeight || 480;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, width, height);

  const base64Data = canvas.toDataURL('image/jpeg');
  preview.src = base64Data;

  // Stop camera stream
  if (describerStream) {
    describerStream.getTracks().forEach(track => track.stop());
    describerStream = null;
  }

  video.style.display = 'none';
  preview.style.display = 'block';
  const captureBtn = document.getElementById('describer-btn-capture');
  if (captureBtn) captureBtn.style.display = 'none';

  // Trigger AI analysis
  analyzeDescriberPhoto(base64Data.split(',')[1]);
}

async function analyzeDescriberPhoto(base64Data) {
  const loading = document.getElementById('describer-loading');
  const resultCard = document.getElementById('describer-result');
  const resultText = document.getElementById('describer-result-text');
  
  if (loading) loading.style.display = 'flex';
  if (resultCard) resultCard.style.display = 'none';

  const prompt = currentLanguage === 'ge'
    ? "შენ ხარ მხედველობის დარღვევის მქონე ადამიანის თვალები და ვიზუალური მეგზური. დეტალურად, ცოცხლად და საინტერესოდ აღწერე სურათზე ნაჩვენები მთლიანი გარემო ქართულ ენაზე. გადმოეცი ფერები, განათება, ობიექტები და მათი ზუსტი განლაგება (მარცხნივ, მარჯვნივ, წინ, ფონზე), ადამიანები, შენობები/ინტერიერი, ატმოსფერო და საინტერესო დეტალები. ბუნებრივად შეეხე გადაადგილებისთვის საჭირო დეტალებსაც (გზა, კარები, საფეხურები), მაგრამ ნუ შემოიფარგლები მხოლოდ ბარიერებით. აღწერა უნდა იყოს მდიდარი, ნათელი და აღქმადი (დაახლოებით 3-5 გამართული წინადადება)."
    : "You are the eyes and visual guide for a visually impaired user. Provide a rich, vivid, and detailed description of the entire environment in English. Describe colors, lighting, objects, spatial layout (left, right, ahead, background), people, interior/exterior architecture, atmosphere, and interesting details. Naturally include practical elements for mobility (pathways, doors, steps), but do not focus solely on obstacles. Keep it engaging, natural, and descriptive (around 3-5 well-formed sentences).";

  try {
    const userApiKey = localStorage.getItem('user_gemini_api_key') || "CONFIGURE_SERVER_SIDE_API_KEY";
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${userApiKey}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt + (window.siteConfig?.managed_ai?.scanner_instructions ? '\nAdditional administrator instructions: ' + window.siteConfig.managed_ai.scanner_instructions : '') },
              {
                inlineData: {
                  mimeType: "image/jpeg",
                  data: base64Data
                }
              }
            ]
          }
        ]
      })
    });

    if (!res.ok) throw new Error("Gemini API returned error: " + res.status);
    
    const data = await res.json();
    const parts = data.candidates?.[0]?.content?.parts || [];
    let text = '';
    for (const p of parts) {
      if (p.text && !p.thought) {
        text += p.text;
      }
    }
    if (!text && parts.length > 0) {
      text = parts[parts.length - 1].text || '';
    }
    text = text.trim();
    
    describerLastDescription = text;
    
    if (loading) loading.style.display = 'none';
    if (resultText) resultText.textContent = text;
    if (resultCard) resultCard.style.display = 'block';

    // Automatically speak the text aloud!
    playDescriberVoice();

  } catch (err) {
    console.error("Gemini description failed:", err);
    if (loading) loading.style.display = 'none';
    alert(currentLanguage === 'ge' ? 'ანალიზი ვერ მოხერხდა: ' + err.message : 'Analysis failed: ' + err.message);
    resetDescriberCamera();
  }
}

async function playDescriberVoice() {
  if (!describerLastDescription) return;

  // For Georgian language, use Google Cloud Text-to-Speech API to ensure a natural WaveNet voice
  if (currentLanguage === 'ge') {
    try {
      const apiKey = "CONFIGURE_SERVER_SIDE_API_KEY";
      const url = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${apiKey}`;
      
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          input: { text: describerLastDescription },
          voice: { 
            languageCode: "ka-GE", 
            name: "ka-GE-Wavenet-A"
          },
          audioConfig: { audioEncoding: "MP3" }
        })
      });

      if (!response.ok) {
        throw new Error("TTS API returned status: " + response.status);
      }

      const data = await response.json();
      if (data.audioContent) {
        const audio = new Audio("data:audio/mp3;base64," + data.audioContent);
        audio.play();
        return;
      }
    } catch (err) {
      console.error("Google Cloud TTS API failed, falling back to SpeechSynthesis:", err);
    }
  }

  // Fallback to native browser speech synthesis
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(describerLastDescription);
    utterance.lang = currentLanguage === 'ge' ? 'ka-GE' : 'en-US';
    
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang.startsWith(currentLanguage === 'ge' ? 'ka' : 'en'));
    if (voice) {
      utterance.voice = voice;
    }
    
    window.speechSynthesis.speak(utterance);
  } else {
    console.warn('Speech synthesis not supported in this browser.');
  }
}

// ==========================================
// MANUAL BARRIER REPORTING SYSTEM
// ==========================================

function startBarrierLocationSelection() {
  window.isSelectingBarrierLocation = true;
  if (window.map) {
    window.map.getCanvas().style.cursor = 'crosshair';
  }
  const banner = document.getElementById('barrier-selection-banner');
  if (banner) {
    banner.style.display = 'flex';
  }
  if (typeof showToast === 'function') {
    showToast(currentLanguage === 'ge' ? 'დააწკაპუნეთ რუკაზე ბარიერის ადგილას' : 'Click on map to mark barrier location', 'info');
  }
}

function cancelBarrierLocationSelection() {
  window.isSelectingBarrierLocation = false;
  if (window.map) {
    window.map.getCanvas().style.cursor = '';
  }
  const banner = document.getElementById('barrier-selection-banner');
  if (banner) {
    banner.style.display = 'none';
  }
}

function openBarrierReportModal(lat, lng) {
  const modal = document.getElementById('barrier-report-modal');
  if (!modal) return;
  
  const latInput = document.getElementById('barrier-lat');
  const lngInput = document.getElementById('barrier-lng');
  if (latInput) latInput.value = lat || '';
  if (lngInput) lngInput.value = lng || '';

  const addrInput = document.getElementById('barrier-address');
  if (addrInput && (!addrInput.value || addrInput.value === '')) {
    addrInput.value = (lat && lng) ? `კოორდინატები: ${parseFloat(lat).toFixed(5)}, ${parseFloat(lng).toFixed(5)}` : '';
  }

  modal.classList.add('active');
}

function closeBarrierReportModal() {
  const modal = document.getElementById('barrier-report-modal');
  if (modal) modal.classList.remove('active');
}

let barrierPhotoBase64 = '';

function handleBarrierPhotoChange(event) {
  const file = event.target.files[0];
  if (!file) return;
  const label = document.getElementById('txt-barrier-photo-label');
  if (label) label.textContent = file.name;

  const reader = new FileReader();
  reader.onload = function(e) {
    barrierPhotoBase64 = e.target.result;
    const preview = document.getElementById('barrier-photo-preview');
    const container = document.getElementById('barrier-photo-preview-container');
    if (preview) preview.src = barrierPhotoBase64;
    if (container) container.style.display = 'block';
  };
  reader.readAsDataURL(file);
}

function removeBarrierPhoto() {
  barrierPhotoBase64 = '';
  const fileInput = document.getElementById('barrier-photo-input');
  if (fileInput) fileInput.value = '';
  const preview = document.getElementById('barrier-photo-preview');
  const container = document.getElementById('barrier-photo-preview-container');
  const label = document.getElementById('txt-barrier-photo-label');
  const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
  
  if (preview) preview.src = '';
  if (container) container.style.display = 'none';
  if (label) label.textContent = isEn ? 'Take photo / Choose file' : 'ფოტოს გადაღება / ფაილის არჩევა';
}
window.removeBarrierPhoto = removeBarrierPhoto;

async function submitBarrierReport(event) {
  event.preventDefault();
  
  if (!barrierPhotoBase64) {
    const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
    alert(isEn ? 'Please attach a photo of the barrier.' : 'გთხოვთ ატვირთოთ ბარიერის ფოტო.');
    return;
  }
  
  const category = document.getElementById('barrier-category')?.value || 'other_barrier';
  const severity = document.querySelector('input[name="barrier-severity"]:checked')?.value || 'warning';
  const address = document.getElementById('barrier-address')?.value || '';
  const comment = document.getElementById('barrier-comment')?.value || '';
  const lat = parseFloat(document.getElementById('barrier-lat')?.value || 0);
  const lng = parseFloat(document.getElementById('barrier-lng')?.value || 0);

  let categoryTitle = 'ფიზიკური ბარიერი';
  if (category === 'stairs_no_ramp') categoryTitle = 'კიბე პანდუსის გარეშე';
  if (category === 'blocked_path') categoryTitle = 'ჩახერგილი ტაქტილური ბილიკი / ტროტუარი';
  if (category === 'damaged_ramp') categoryTitle = 'დაზიანებული / ვიწრო პანდუსი';
  if (category === 'broken_traffic_light') categoryTitle = 'გაუმართავი ხმოვანი შუქნიშანი';
  if (category === 'inaccessible_door') categoryTitle = 'არაადაპტირებული შესასვლელი კარი';
  if (category === 'inaccessible_toilet') categoryTitle = 'არაადაპტირებული საპირფარეშო';

  const payload = {
    photo: barrierPhotoBase64 || 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    ai_title: categoryTitle,
    ai_category: category,
    ai_status: severity === 'critical' ? 'red' : 'yellow',
    ai_analysis: comment || categoryTitle,
    ai_features: [categoryTitle],
    user_address: address,
    user_comment: comment,
    lat: lat,
    lng: lng
  };

  try {
    const res = await fetch('/submit_scan.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.success) {
      if (typeof showToast === 'function') {
        showToast(currentLanguage === 'ge' ? 'ბარიერი წარმატებით დარეგისტრირდა!' : 'Barrier report saved successfully!', 'success');
      } else {
        alert(currentLanguage === 'ge' ? 'ბარიერი წარმატებით დარეგისტრირდა!' : 'Barrier report saved successfully!');
      }
      closeBarrierReportModal();
      document.getElementById('barrier-report-form')?.reset();
      removeBarrierPhoto();
      
      if (typeof fetchPlaces === 'function') {
        fetchPlaces();
      }
    } else {
      alert(data.error || 'შეცდომა გაგზავნისას');
    }
  } catch (err) {
    console.error('Submit barrier failed:', err);
    alert(currentLanguage === 'ge' ? 'შეცდომა გაგზავნისას. სცადეთ ხელახლა.' : 'Error sending report. Please try again.');
  }
}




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

function handleScannerUpload(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    const isEn = typeof currentLanguage !== 'undefined' && currentLanguage === 'en';
    alert(isEn ? 'Please choose an image file (PNG, JPG, WebP).' : 'გთხოვთ აირჩიოთ ფოტოსურათი (PNG, JPG, WebP).');
    return;
  }

  const reader = new FileReader();
  reader.onload = function(e) {
    const dataUrl = e.target.result;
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
  };
  reader.readAsDataURL(file);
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
    const userApiKey = localStorage.getItem('user_gemini_api_key') || "CONFIGURE_SERVER_SIDE_API_KEY";
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${userApiKey}`, {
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
        pill.innerHTML = `<span class="material-symbols-rounded" aria-hidden="true" style="font-size: 14px; color: #16a34a;">${info.icon}</span> <span>${isEn ? info.nameEn : info.nameGe}</span>`;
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
