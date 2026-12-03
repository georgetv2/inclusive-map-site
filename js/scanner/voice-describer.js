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
let describerAudio = null;
let describerAudioUrl = null;
let describerVoiceRequest = 0;

function stopDescriberVoice() {
  describerVoiceRequest++;
  if (describerAudio) { describerAudio.pause(); describerAudio = null; }
  if (describerAudioUrl) { URL.revokeObjectURL(describerAudioUrl); describerAudioUrl = null; }
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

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
  
  stopDescriberVoice();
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
  if (!video || !canvas || !preview || !window.imvConfirmAIProvider?.()) return;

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

  stopDescriberVoice();
  const request = describerVoiceRequest;
  try {
    const configResponse = await fetch('/voice-api.php', {cache: 'no-store'});
    if (!configResponse.ok) throw new Error('Voice configuration unavailable');
    const config = await configResponse.json();
    if (!config.configured) throw new Error('Voice service unavailable');
    const response = await fetch('/voice-api.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({action: 'speak', csrf: config.csrf, lang: currentLanguage === 'ge' ? 'ka' : 'en', text: describerLastDescription, cache_text: true})
    });
    if (!response.ok) throw new Error('Voice service returned status: ' + response.status);
    const audioBlob = await response.blob();
    if (request !== describerVoiceRequest) return;
    describerAudioUrl = URL.createObjectURL(audioBlob);
    describerAudio = new Audio(describerAudioUrl);
    describerAudio.onended = () => { if (request === describerVoiceRequest) stopDescriberVoice(); };
    await describerAudio.play();
    return;
  } catch (err) {
    if (request !== describerVoiceRequest) return;
    console.error('Voice service failed, falling back to SpeechSynthesis:', err);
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

