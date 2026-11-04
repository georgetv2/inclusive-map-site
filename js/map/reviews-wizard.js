// Detailed Accessibility Reviews Storage & Retrieval
    const wizardText = (ge, en) => document.documentElement.lang === 'en' ? en : ge;
    function getPlaceAccessibilityDetails(place) {
      return place.accessibilityReviews || {
        ramp: 0, rampTotal: 0,
        toilet: 0, toiletTotal: 0,
        space: 0, spaceTotal: 0,
        staff: 0, staffTotal: 0
      };
    }

    let currentlyReviewingPlaceId = null;
    let reviewPhotoPreviewUrl = null;

    function clearReviewPhotoSelection() {
      const form = document.getElementById('review-photo-form');
      if (form) { form._selectedPhoto = null; form._selectedPhotos = []; }
      const picker = document.getElementById('review-photo-picker');
      const camera = document.getElementById('review-photo-camera');
      if (picker) picker.value = '';
      if (camera) camera.value = '';
      if (reviewPhotoPreviewUrl) URL.revokeObjectURL(reviewPhotoPreviewUrl);
      reviewPhotoPreviewUrl = null;
      const preview = document.getElementById('review-photo-preview');
      if (preview) {
        preview.hidden = true;
        preview.querySelector('img').removeAttribute('src');
        preview.querySelector('span').textContent = '';
      }
      document.getElementById('review-photo-dropzone')?.classList.remove('has-file', 'drag-over');
    }

    function setReviewPhotoFile(file, files = [file]) {
      const form = document.getElementById('review-photo-form');
      if (!form || !file) return;
      const status = form.querySelector('.place-details-upload-status');
      if (files.length > 3 || files.some(photo => !photo.type.startsWith('image/') || photo.size > 10 * 1024 * 1024)) {
        clearReviewPhotoSelection();
        status.textContent = currentLanguage === 'en' ? 'Choose up to 3 images, each smaller than 10 MB.' : 'აირჩიეთ მაქსიმუმ 3 ფოტო, თითოეული 10 მბ-ზე ნაკლები.';
        return;
      }
      clearReviewPhotoSelection();
      form._selectedPhoto = file; form._selectedPhotos = files;
      reviewPhotoPreviewUrl = URL.createObjectURL(file);
      const preview = document.getElementById('review-photo-preview');
      preview.querySelector('img').src = reviewPhotoPreviewUrl;
      preview.querySelector('span').textContent = files.map(photo => photo.name).join(', ');
      preview.hidden = false;
      document.getElementById('review-photo-dropzone').classList.add('has-file');
      status.textContent = '';
    }

    document.addEventListener('DOMContentLoaded', () => {
      const zone = document.getElementById('review-photo-dropzone');
      const picker = document.getElementById('review-photo-picker');
      const camera = document.getElementById('review-photo-camera');
      if (!zone || !picker || !camera) return;
      zone.addEventListener('click', event => { if (!event.target.closest('button')) picker.click(); });
      zone.addEventListener('keydown', event => {
        if (event.target === zone && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); picker.click(); }
      });
      document.getElementById('review-photo-pick-btn').addEventListener('click', () => picker.click());
      document.getElementById('review-photo-camera-btn').addEventListener('click', () => camera.click());
      picker.addEventListener('change', () => setReviewPhotoFile(picker.files[0], [...picker.files]));
      camera.addEventListener('change', () => setReviewPhotoFile(camera.files[0]));
      zone.addEventListener('dragenter', event => { event.preventDefault(); zone.classList.add('drag-over'); });
      zone.addEventListener('dragover', event => { event.preventDefault(); zone.classList.add('drag-over'); });
      zone.addEventListener('dragleave', event => { event.preventDefault(); if (!zone.contains(event.relatedTarget)) zone.classList.remove('drag-over'); });
      zone.addEventListener('drop', event => {
        event.preventDefault();
        zone.classList.remove('drag-over');
        setReviewPhotoFile(event.dataTransfer?.files?.[0], [...(event.dataTransfer?.files || [])]);
      });
    });

    let placeReviewGeneration=0,placeReviewCsrf='',placeReviewFocus=null;
    const prText=(ge,en)=>currentLanguage==='ge'?ge:en;
    const prLabels={ramp:['შესასვლელი და პანდუსი','Entrance and ramp'],toilet:['საპირფარეშო','Restroom'],space:['შიდა სივრცე','Interior'],staff:['პერსონალის დახმარება','Staff assistance'],parking:['შშმპ პარკირება','Accessible parking']};
    function reviewPlace(id){
      const main=places.find(place=>Number(place.id)===Number(id));if(main)return main;
      const tourist=window.imvTourismReviewPlaces?.find(place=>Number(place.outingId)===Number(id)||Number(place.legacyOutingId)===Number(id));if(!tourist)return null;
      const linked=places.find(place=>Number(place.id)===Number(tourist.mainPlaceId));if(linked)return linked;
      return {id:Number(tourist.outingId),titleGE:tourist.nameKa||tourist.name,titleEN:tourist.name||tourist.nameKa,category:'tourism'};
    }
    function applyPlaceReview(place,data){place.accessibilityReviews=data.summary;place.myAccessibilityReview=data.my_review||null;place.rating=data.summary?.rating??null;}
    function showPlaceReviewSummary(summary){const box=document.getElementById('place-review-summary');box.replaceChildren();const count=Number(summary?.count)||0;const title=document.createElement('strong');title.textContent=count?'★ '+Number(summary.rating).toFixed(1)+' / 5 · '+count+' '+prText('შეფასება','reviews'):prText('ჯერ არ შეფასებულა','Not rated yet');box.append(title);const note=document.createElement('small');note.textContent=prText('მომხმარებლების გამოცდილება · არ ანიჭებს ობიექტს ვერიფიკაციას','Visitor experience · does not verify venue accessibility');box.append(note);if(!summary)return;const criteria=reviewPlace(currentlyReviewingPlaceId)?.category==='parking'?['parking']:Object.keys(prLabels);for(const key of criteria){const total=Number(summary[key+'Total'])||0;if(!total)continue;const row=document.createElement('small');row.textContent=prLabels[key][currentLanguage==='ge'?0:1]+': '+Number(summary[key])+'/'+total+' '+prText('დადებითი პასუხი','positive answers');box.append(row);}}
    async function openReviewModal(placeId,missionPlaces=null){
      const place=reviewPlace(placeId);if(!place){showToast(prText('ობიექტი ვერ მოიძებნა.','Place not found.'),'error');return;}
      if(typeof currentUser==='undefined'||!currentUser){
        if(window.innerWidth<=768)window.closePlaceDetails?.();
        showToast(prText('შეფასებისთვის გაიარე ავტორიზაცია.','Please sign in to leave a review.'),'info');
        window.openAuthModal?.();return;
      }
      const generation=++placeReviewGeneration;currentlyReviewingPlaceId=Number(place.id);placeReviewFocus=document.activeElement;const modal=document.getElementById('review-modal'),form=document.getElementById('review-form');form.reset();
      const missionPicker=document.getElementById('review-mission-places'),missionField=document.getElementById('review-mission-places-field');missionField.hidden=!missionPlaces||missionPlaces.length<2;missionPicker.replaceChildren();if(!missionField.hidden){for(const item of missionPlaces){const option=document.createElement('option');option.value=item.id;option.textContent=(currentLanguage==='ge'?item.titleGE:item.titleEN)||item.titleGE||item.titleEN;missionPicker.append(option);}missionPicker.value=String(place.id);missionPicker.onchange=()=>openReviewModal(Number(missionPicker.value),missionPlaces);}document.getElementById('review-mission-places-label').textContent=prText('აირჩიე გასვლის ობიექტი','Choose a place from your outing');
      document.getElementById('review-place-title').textContent=(currentLanguage==='ge'?place.titleGE:place.titleEN)||place.titleGE||place.titleEN||'';
      document.getElementById('txt-review-modal-title').textContent=prText('ხელმისაწვდომობის შეფასება','Rate accessibility');document.getElementById('place-review-hint').textContent=prText('შეაფასე მხოლოდ ის, რაც ნახე ან გამოიყენე. უცნობი პასუხი ქულას არ ამცირებს.','Rate only what you used or saw. Unknown answers do not lower the score.');
      const answers={ramp:[['კომფორტულია','Comfortable'],['რთულია','Difficult'],['ვერ შევედი','Could not enter']],toilet:[['კომფორტულია','Comfortable'],['რთულია','Difficult'],['ვერ გამოვიყენე','Could not use']],space:[['თავისუფლად','Easy to move'],['შეზღუდულად','Difficult to move'],['ვერ გადავადგილდი','Could not move']],staff:[['დამეხმარნენ','Helpful'],['ნაწილობრივ','Partly helpful'],['დახმარება ვერ მივიღე','Could not get help']],parking:[['გამოსაყენებელია','Usable'],['რთულია','Difficult'],['ვერ გამოვიყენე','Could not use']]};
      for(const key of Object.keys(prLabels)){const field=form.querySelector('[data-review-criterion="'+key+'"]');field.hidden=place.category==='parking'&&key!=='parking';field.disabled=field.hidden;document.getElementById('txt-review-'+key+'-label').textContent=prLabels[key][currentLanguage==='ge'?0:1];['yes','hard','no'].forEach((suffix,i)=>document.getElementById('txt-opt-'+key+'-'+suffix).textContent=answers[key][i][currentLanguage==='ge'?0:1]);document.getElementById('txt-opt-'+key+'-unknown').textContent=prText('არ ვიცი / არ გამომიყენებია','Not used / unknown');}
      document.getElementById('txt-review-cancel-btn').textContent=prText('გაუქმება','Cancel');document.getElementById('txt-review-submit-btn').textContent=prText('შეფასების შენახვა','Save review');const status=document.getElementById('place-review-status');status.textContent=prText('შეფასება იტვირთება…','Loading review…');document.getElementById('txt-review-submit-btn').disabled=true;document.getElementById('place-review-delete').hidden=true;showPlaceReviewSummary(place.accessibilityReviews);
      const photoForm = document.getElementById('review-photo-form');
      const photoSection=photoForm?.closest('.review-photo-section');if(photoSection)photoSection.hidden=place.category==='tourism';
      if (photoForm) {
        photoForm.dataset.placeId = String(placeId);
        photoForm.reset();
        clearReviewPhotoSelection();
        photoForm.querySelector('.place-details-upload-status').textContent = '';
      }
      const isEn = currentLanguage === 'en';
      document.getElementById('review-photo-title').textContent = isEn ? 'Add an accessibility photo' : 'დაამატეთ ადაპტაციის ფოტო';
      document.getElementById('review-photo-description').textContent = isEn ? 'Optional. Send the photo separately; it appears after admin approval.' : 'არასავალდებულოა. ფოტო ცალკე გაგზავნეთ; გამოჩნდება ადმინის დამტკიცების შემდეგ.';
      document.getElementById('review-photo-rights').textContent = isEn ? 'I may share this photo' : 'ამ ფოტოს გაზიარების უფლება მაქვს';
      document.getElementById('review-photo-submit').textContent = isEn ? 'Send photo' : 'ფოტოს გაგზავნა';
      document.getElementById('review-photo-limit').textContent = isEn ? 'Up to 3 photos, 10 MB each. Photos are optimized automatically.' : 'მაქსიმუმ 3 ფოტო, თითოეული 10 მბ-მდე. ფოტოები ავტომატურად შემცირდება.';
      document.querySelector('.review-photo-field-label').textContent = isEn ? 'What does the photo show?' : 'რას აჩვენებს ფოტო?';
      document.getElementById('review-photo-drop-title').textContent = isEn ? 'Drop a photo here' : 'გადმოიტანეთ ფოტო აქ';
      document.getElementById('review-photo-drop-hint').textContent = isEn ? 'or choose a file' : 'ან აირჩიეთ ფაილი';
      document.getElementById('review-photo-pick-btn').textContent = isEn ? 'Choose photo' : 'აირჩიეთ ფოტო';
      document.getElementById('review-photo-camera-btn').textContent = isEn ? 'Take photo' : 'გადაიღეთ ფოტო';
      if (photoForm) {
        const options = photoForm.querySelectorAll('select[name="category"] option');
        const labels = isEn ? ['Entrance and ramp', 'Interior', 'Restroom', 'Parking'] : ['შესასვლელი და პანდუსი', 'შიდა სივრცე', 'სველი წერტილი', 'პარკინგი'];
        options.forEach((option,index)=>{option.textContent=labels[index];option.disabled=place.category==='parking'&&option.value!=='parking';});if(place.category==='parking')photoForm.querySelector('select').value='parking';
      }


      modal.classList.add('active');modal.querySelector('.modal-close-btn')?.focus();
      try{const response=await fetch('/api/v1/place-reviews/?place_id='+Number(place.id),{credentials:'same-origin',cache:'no-store'}),data=await response.json();if(generation!==placeReviewGeneration)return;if(!response.ok||!data.ok||!data.csrf)throw Error('unavailable');placeReviewCsrf=data.csrf;applyPlaceReview(place,data);showPlaceReviewSummary(data.summary);for(const key of Object.keys(prLabels)){const value=data.my_review?.[key];form.elements['review-'+key].value=Number.isInteger(value)&&[-1,0,1].includes(value)?String(value):'unknown';}document.getElementById('place-review-delete').textContent=prText('ჩემი შეფასების წაშლა','Delete my review');document.getElementById('place-review-delete').hidden=!data.my_review;status.textContent=data.my_review?prText('შენი შეფასება უკვე შენახულია. შეგიძლია განაახლო.','Your review is saved. You can update it.') : '';document.getElementById('txt-review-submit-btn').disabled=false;}catch(error){if(generation===placeReviewGeneration)status.textContent=prText('ვერ ჩაიტვირთა. დახურე ფანჯარა და სცადე ხელახლა.','Could not load. Close this window and try again.');}
    }
    function closeReviewModal(event=null){event?.preventDefault();document.getElementById('review-modal')?.classList.remove('active');currentlyReviewingPlaceId=null;++placeReviewGeneration;clearReviewPhotoSelection();if(placeReviewFocus?.isConnected)placeReviewFocus.focus({preventScroll:true});placeReviewFocus=null;}
    function refreshPlaceReviewViews(place){if(typeof renderPlaces==='function')renderPlaces();if(typeof activePopup!=='undefined'&&activePopup?.isOpen?.())activePopup.remove();const gallery=document.getElementById('place-details-gallery');if(document.body.classList.contains('place-details-open')&&Number(gallery?.dataset.placeId)===Number(place.id))openPlaceDetails(place.id);if(typeof publicPersonData!=='undefined'&&publicPersonData&&document.getElementById('drawer-view-public-profile')?.classList.contains('active'))openPublicProfile(publicPersonData.id,true);window.dispatchEvent(new CustomEvent('place-review-updated',{detail:{placeId:place.id}}));}
    async function writePlaceReview(method){const place=reviewPlace(currentlyReviewingPlaceId);if(!place)return;const form=document.getElementById('review-form'),button=document.getElementById('txt-review-submit-btn'),remove=document.getElementById('place-review-delete'),status=document.getElementById('place-review-status');if(button.disabled)return;const choices={};for(const key of Object.keys(prLabels)){const field=form.querySelector('[data-review-criterion="'+key+'"]'),value=form.elements['review-'+key].value;choices[key]=!field.hidden&&value!=='unknown'?Number(value):null;}
      if(method==='POST'&&!Object.values(choices).some(v=>Number.isInteger(v))){status.textContent=prText('მინიმუმ ერთი პირობა შეაფასე, რომელიც ნახე ან გამოიყენე.','Rate at least one condition you used or saw.');return;}button.disabled=true;remove.disabled=true;const placeId=Number(place.id),generation=placeReviewGeneration;
      try{const response=await fetch('/api/v1/place-reviews/',{method,credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({place_id:placeId,choices,csrf:placeReviewCsrf})}),data=await response.json();if(!response.ok||!data.ok)throw Error('save');applyPlaceReview(place,data);if(generation===placeReviewGeneration)closeReviewModal();refreshPlaceReviewViews(place);showToast(method==='DELETE'?prText('შენი შეფასება წაიშალა.','Your review was deleted.'):prText('შეფასება შენახულია. გმადლობთ!','Review saved. Thank you!'),'success');}catch(error){if(generation===placeReviewGeneration)status.textContent=prText('ვერ შეინახა. პასუხები შენარჩუნებულია — სცადე ხელახლა.','Could not save. Your answers are kept — please try again.');}finally{button.disabled=false;remove.disabled=false;}
    }
    async function submitReview(event){event.preventDefault();await writePlaceReview('POST');}
    async function deletePlaceReview(){await writePlaceReview('DELETE');}
    document.addEventListener('keydown',event=>{const modal=document.getElementById('review-modal');if(!modal?.classList.contains('active'))return;if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();closeReviewModal();return;}if(event.key==='Tab'){const items=[...modal.querySelectorAll('button,input,select,textarea,summary,[tabindex="0"]')].filter(el=>!el.disabled&&el.getClientRects().length);const first=items[0],last=items[items.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}},true);

    const placeReviewMissions=new Map();
    function renderMissionPlaceReviewButton(req,classes='btn-action btn-action-secondary'){const stops=req.outing_plan?.stops||req.outing_stops||[];if(!Number(req.place_id)&&!stops.some(s=>Number(s.place_id)>0))return '';placeReviewMissions.set(String(req.id),req);return '<button type="button" class="'+classes+'" data-mission-place-review="'+encodeURIComponent(String(req.id)).replace(/'/g,'%27')+'">'+prText(stops.length>1?'ობიექტების შეფასება':'ობიექტის შეფასება',stops.length>1?'Rate places':'Rate place')+'</button>';}
    async function openMissionPlaceReview(id){try{let req=placeReviewMissions.get(String(id));if(!req)throw Error('missing');if(req.outing_id&&!req.outing_plan?.stops?.length&&!req.outing_stops?.length&&!String(id).startsWith('plan_')){const response=await fetch('/get_requests.php?feed=detail&id='+encodeURIComponent(id),{cache:'no-store'}),data=await response.json();if(response.ok&&data.request)req={...req,...data.request};}const stops=req.outing_plan?.stops||req.outing_stops||[];const ids=[...new Set(stops.length?stops.map(s=>Number(s.place_id)):[Number(req.place_id)])];if(ids.some(placeId=>placeId>=1800000000)&&!window.imvTourismReviewPlaces){const response=await fetch('/tourism-data.php',{cache:'no-store'}),data=await response.json();if(response.ok&&data.ok)window.imvTourismReviewPlaces=data.places;}const venues=[...new Map(ids.map(placeId=>reviewPlace(placeId)).filter(Boolean).map(place=>[Number(place.id),place])).values()];if(!venues.length)throw Error('missing');await openReviewModal(venues[0].id,venues);}catch(error){showToast(prText('ობიექტი ვერ ჩაიტვირთა. სცადე ხელახლა.','Could not load this place. Please try again.'),'error');}}
    document.addEventListener('click',event=>{const button=event.target.closest('[data-mission-place-review]');if(button){event.preventDefault();openMissionPlaceReview(decodeURIComponent(button.dataset.missionPlaceReview));}});

    // Handle accessibility feedback (Like / Dislike reactions)
    function handleReaction(placeId, type) {
      const place = places.find(p => p.id === placeId);
      if (!place) return;

      // Initialize state properties if missing
      if (place.likes === undefined) place.likes = 0;
      if (place.dislikes === undefined) place.dislikes = 0;
      if (!place.userReaction) place.userReaction = null;

      const previousReaction = place.userReaction;

      if (type === 'like') {
        if (previousReaction === 'like') {
          // Undo like
          place.likes = Math.max(0, place.likes - 1);
          place.userReaction = null;
        } else {
          // Apply like
          place.likes += 1;
          if (previousReaction === 'dislike') {
            place.dislikes = Math.max(0, place.dislikes - 1);
          }
          place.userReaction = 'like';
        }
      } else if (type === 'dislike') {
        if (previousReaction === 'dislike') {
          // Undo dislike
          place.dislikes = Math.max(0, place.dislikes - 1);
          place.userReaction = null;
        } else {
          // Apply dislike
          place.dislikes += 1;
          if (previousReaction === 'like') {
            place.likes = Math.max(0, place.likes - 1);
          }
          place.userReaction = 'dislike';
        }
      }

      // Save reaction locally in localStorage to persist user choice
      localStorage.setItem(`reaction_v2_${placeId}`, place.userReaction || '');
      localStorage.setItem(`likes_v2_${placeId}`, place.likes);
      localStorage.setItem(`dislikes_v2_${placeId}`, place.dislikes);

      // Re-render place cards to update UI
      renderPlaces();
    }

    // Copy place sharing link to clipboard
    function sharePlace(placeId) {
      const url = `${window.location.origin}${window.location.pathname}?place=${placeId}`;
      navigator.clipboard.writeText(url).then(() => {
        alert(currentLanguage === 'ge' ? 'ლინკი წარმატებით დაკოპირდა!' : 'Link copied successfully!');
      }).catch(err => {
        console.error('Could not copy link:', err);
      });
    }



    let currentWizardStep = 1;
    let addressItemCount = 0;

    function getCategoryDropdownHtml() {
      let optionsHtml = '';
      rawCategories.forEach(c => {
        // Emojis are removed per user request: "ემოჯები არ უნდა კატეგორიებს ობიექტის დამატებაში"
        const name = currentLanguage === 'ge' ? c.nameGE : c.nameEN;
        optionsHtml += `<option value="${c.id}">${name}</option>`;
      });

      // Add "Other" (სხვა) category at the end per user request
      const otherName = currentLanguage === 'ge' ? 'სხვა' : 'Other';
      optionsHtml += `<option value="other">${otherName}</option>`;

      return `
        <select class="form-control branch-category" required style="height: 42px;">
          ${optionsHtml}
        </select>
      `;
    }

    function toggleTermsAccept(checkbox) {
      const nextBtn = document.getElementById('btn-wizard-next-1');
      if (nextBtn) {
        nextBtn.disabled = !checkbox.checked;
        nextBtn.style.opacity = checkbox.checked ? '1' : '0.5';
      }
    }

    function goToWizardStep(step) {

      if (step === 3) {
        const mount = document.getElementById('wizard-invoice-dynamic-mount');
        const businessAnnualFee = window.siteConfig?.business?.annual_fee ?? 35;
        const businessCurrency = window.siteConfig?.business?.currency || 'GEL';
        if (mount && !mount.hasChildNodes()) {
          mount.innerHTML = `
            <div style="text-align: center; margin-bottom: 20px;">
              <span style="font-size: 3rem;">🎉</span>
              <h4 style="font-family: var(--font-firago); font-weight: 500; margin-top: 10px; color: var(--heading);" id="invoice-status-title">${wizardText('განაცხადი წარმატებით მიღებულია!', 'Your application has been received!')}</h4>
              <p style="font-size: 0.88rem; color: var(--text-light); margin-top: 4px;">${wizardText('ოფიციალური ინვოისი ასევე გამოიგზავნა თქვენს ელ-ფოსტაზე. ობიექტის რუკაზე გასააქტიურებლად გთხოვთ გადმორიცხოთ სიმბოლური საფასური მითითებულ რეკვიზიტებზე.', 'An official invoice has also been emailed to you. To activate your venues on the map, please pay the stated support fee using the bank details below.')}</p>
            </div>

            <div class="invoice-box">
              <div style="display: flex; justify-content: space-between; margin-bottom: 10px; font-size: 0.9rem;">
                <span>${wizardText('დამატებული მისამართები:', 'Added addresses:')}</span>
                <strong id="invoice-branches-count" style="color: var(--heading);">${wizardText('1 ფილიალი', '1 branch')}</strong>
              </div>
              <div style="display: flex; justify-content: space-between; padding-top: 10px; border-top: 1px dashed rgba(34, 197, 94, 0.3); font-size: 1.05rem;">
                <span>${wizardText('წლიური გადასახდელი თანხა:', 'Annual amount due:')}</span>
                <strong id="invoice-total-amount" style="color: #22c55e;">${businessAnnualFee} ${businessCurrency} / ${wizardText('წელი', 'year')}</strong>
              </div>
              <div style="display: flex; justify-content: space-between; margin-top: 8px; font-size: 0.9rem;">
                <span>${wizardText('აქტივაციის პერიოდი:', 'Activation period:')}</span>
                <strong id="invoice-period-range" style="color: var(--heading);">-</strong>
              </div>
            </div>

            <div id="invoice-details-container" style="margin-bottom: 20px;"></div>

            <p style="font-size: 0.8rem; color: var(--text-light); line-height: 1.5; text-align: center; margin-bottom: 20px;">
              ⚠️ <span>${wizardText('მნიშვნელოვანია:', 'Important:')}</span> ${wizardText('დანიშნულების ველში აუცილებლად მიუთითეთ გადარიცხვის დანიშნულება, რათა ადმინისტრატორმა შეძლოს თქვენი გადახდის იდენტიფიცირება და ობიექტების გააქტიურება.', 'Include the invoice reference in the payment description so the administrator can identify your payment and activate the venues.')}
            </p>

            <div class="form-actions" style="margin-top: 20px; border-top: 1px solid var(--border); padding-top: 16px; justify-content: center; gap: 12px;">
              <a href="#" id="btn-download-invoice" target="_blank" class="btn-action btn-action-secondary" style="display: inline-flex; align-items: center; justify-content: center; text-decoration: none; font-weight: 500; background: #2563eb; color: white; border: none; padding: 10px 20px; border-radius: 8px; font-family: var(--font-firago);">
                📥 ${wizardText('ინვოისის ჩამოტვირთვა / ბეჭდვა', 'Download / print invoice')}
              </a>
              <button type="button" class="btn-action btn-action-primary" onclick="closeAddPlaceModal(event)" style="padding: 10px 30px; margin: 0;">${wizardText('დასრულება', 'Done')}</button>
            </div>
          `;
        }
      }

      currentWizardStep = step;
      
      document.querySelectorAll('.wizard-slide').forEach(slide => {
        slide.classList.remove('active');
      });
      const targetSlide = document.getElementById(`wizard-slide-${step}`);
      if (targetSlide) targetSlide.classList.add('active');

      const progressLine = document.getElementById('wizard-progress-line');
      if (progressLine) {
        const percent = ((step - 1) / 2) * 100;
        progressLine.style.width = percent + '%';
      }

      for (let i = 1; i <= 3; i++) {
        const node = document.getElementById(`step-node-${i}`);
        if (node) {
          node.className = 'wizard-step-node';
          if (i < step) {
            node.classList.add('completed');
            node.innerHTML = '<img src="assets/fci/approval.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" />';
          } else if (i === step) {
            node.classList.add('active');
            node.innerHTML = i;
          } else {
            node.innerHTML = i;
          }
        }
      }
    }

    function addNewAddressItem() {
      addressItemCount++;
      const container = document.getElementById('wizard-addresses-container');
      if (!container) return;

      const itemCard = document.createElement('div');
      itemCard.className = 'address-item-card';
      itemCard.id = `address-item-${addressItemCount}`;
      
      itemCard.innerHTML = `
        <div class="address-item-header">
          <span class="address-item-title"><img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> ${wizardText('ფილიალი', 'Branch')} #${container.children.length + 1}</span>
          <button type="button" class="btn-delete-address" onclick="removeAddressItem(this)">${wizardText('წაშლა', 'Remove')}</button>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
          <div class="form-group">
            <label style="font-size: 0.75rem; font-weight: 400; margin-bottom: 4px;">${wizardText('მისამართი (ქართულად)', 'Address (Georgian)')} *</label>
            <div style="display: flex; gap: 8px;">
              <input type="text" class="form-control branch-address-ge" required placeholder="${wizardText('მაგ. პეკინის გამზირი 15', 'e.g. პეკინის გამზირი 15')}" style="flex: 1;" autocomplete="off">
              <button type="button" class="btn-action btn-action-secondary" onclick="getFormCoordsForBranch(this)" style="flex: none; padding: 0 12px; font-size: 0.76rem; font-family: var(--font-firago); height: 42px; border-radius: 10px;" title="${wizardText('GPS-ით მისამართის დადგენა', 'Find address with GPS')}">
                <img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> GPS
              </button>
            </div>
            <input type="hidden" class="branch-coords">
          </div>
          <div class="form-group">
            <label style="font-size: 0.75rem; font-weight: 400; margin-bottom: 4px;">${wizardText('მისამართი (ინგლისურად)', 'Address (English)')} *</label>
            <input type="text" class="form-control branch-address-en" required placeholder="e.g. 15 Pekini Ave" autocomplete="off">
          </div>
          <div class="form-group">
            <label style="font-size: 0.75rem; font-weight: 400; margin-bottom: 4px;">${wizardText('დასახელება (ქართულად)', 'Name (Georgian)')} *</label>
            <input type="text" class="form-control branch-title-ge" required placeholder="${wizardText('მაგ. საბურთალოს ფილიალი', 'e.g. საბურთალოს ფილიალი')}">
          </div>
          <div class="form-group">
            <label style="font-size: 0.75rem; font-weight: 400; margin-bottom: 4px;">${wizardText('დასახელება (ინგლისურად)', 'Name (English)')} *</label>
            <input type="text" class="form-control branch-title-en" required placeholder="e.g. Saburtalo Branch">
          </div>
        </div>
        <div style="margin-bottom: 12px;">
          <div class="form-group">
            <label style="font-size: 0.75rem; font-weight: 400; margin-bottom: 4px;">${wizardText('კატეგორია', 'Category')} *</label>
            ${getCategoryDropdownHtml()}
          </div>
        </div>
        <div class="form-group">
          <label style="font-size: 0.75rem; font-weight: 400; display: block; margin-bottom: 6px;">${wizardText('ადაპტაციის ტიპები', 'Accessibility features')}</label>
          <div class="checkbox-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
            <label class="checkbox-label" style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; cursor: pointer; user-select: none;">
              <input type="checkbox" class="branch-feat-ramp" checked style="width: 16px; height: 16px; cursor: pointer;"> ${accessibilityIcon('wheelchair', 16)} ${wizardText('პანდუსი', 'Ramp')}
            </label>
            <label class="checkbox-label" style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; cursor: pointer; user-select: none;">
              <input type="checkbox" class="branch-feat-toilet" style="width: 16px; height: 16px; cursor: pointer;"> 🚻 ${wizardText('საპირფარეშო', 'Restroom')}
            </label>
            <label class="checkbox-label" style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; cursor: pointer; user-select: none;">
              <input type="checkbox" class="branch-feat-parking" style="width: 16px; height: 16px; cursor: pointer;"> <img src="assets/fci/automotive.svg" style="width: 18px; height: 18px; vertical-align: middle; display: inline-block; " alt="" /> ${wizardText('პარკინგი', 'Parking')}
            </label>
            <label class="checkbox-label" style="display: flex; align-items: center; gap: 6px; font-size: 0.82rem; cursor: pointer; user-select: none;">
              <input type="checkbox" class="branch-feat-braille" style="width: 16px; height: 16px; cursor: pointer;"> ${accessibilityIcon('braille', 16)} ${wizardText('ბრაილი/ბილიკი', 'Braille / tactile path')}
            </label>
          </div>
        </div>
      `;
      container.appendChild(itemCard);
      updateAddressHeaders();
    }

    function removeAddressItem(btn) {
      const container = document.getElementById('wizard-addresses-container');
      if (!container) return;
      if (container.children.length <= 1) {
        alert(currentLanguage === 'ge' ? 'მინიმუმ ერთი მისამართი აუცილებელია!' : 'At least one address is required!');
        return;
      }
      btn.closest('.address-item-card').remove();
      updateAddressHeaders();
    }

    function updateAddressHeaders() {
      const container = document.getElementById('wizard-addresses-container');
      if (!container) return;
      Array.from(container.children).forEach((card, index) => {
        const titleEl = card.querySelector('.address-item-title');
        if (titleEl) {
          titleEl.innerHTML = currentLanguage === 'ge' ? `<img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> ფილიალი #${index + 1}` : `<img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> Branch #${index + 1}`;
        }
      });
    }

    function getFormCoordsForBranch(btn) {
      const card = btn.closest('.address-item-card');
      const hiddenCoordsInput = card ? card.querySelector('.branch-coords') : null;

      const originalText = btn.textContent;
      btn.innerHTML = currentLanguage === 'ge' ? '<img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> იპოვე...' : '<img src="assets/fci/mind_map.svg" style="width: 16px; height: 16px; vertical-align: middle; display: inline-block; " alt="" /> Locating...';
      btn.disabled = true;

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          position => {
            const lat = position.coords.latitude.toFixed(6);
            const lng = position.coords.longitude.toFixed(6);
            if (hiddenCoordsInput) hiddenCoordsInput.value = `${lat}, ${lng}`;

            btn.textContent = currentLanguage === 'ge' ? 'მისამართი...' : 'Address...';

            Promise.all([
              fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=ka`, { headers: { 'User-Agent': 'InclusionHub/1.0' } }).then(r => r.json()),
              fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=en`, { headers: { 'User-Agent': 'InclusionHub/1.0' } }).then(r => r.json())
            ])
            .then(([geData, enData]) => {
              if (card) {
                const addressGeInput = card.querySelector('.branch-address-ge');
                const addressEnInput = card.querySelector('.branch-address-en');

                if (addressGeInput && geData && geData.display_name) {
                  const addrObj = geData.address || {};
                  const streetStr = (addrObj.road || '') + (addrObj.house_number ? ' ' + addrObj.house_number : '');
                  const cityStr = addrObj.city || addrObj.suburb || addrObj.town || '';
                  const formattedGe = streetStr ? (streetStr + (cityStr ? ', ' + cityStr : '')) : geData.display_name;
                  addressGeInput.value = formattedGe;
                }

                if (addressEnInput && enData && enData.display_name) {
                  const addrObj = enData.address || {};
                  const streetStr = (addrObj.road || '') + (addrObj.house_number ? ' ' + addrObj.house_number : '');
                  const cityStr = addrObj.city || addrObj.suburb || addrObj.town || '';
                  const formattedEn = streetStr ? (streetStr + (cityStr ? ', ' + cityStr : '')) : enData.display_name;
                  addressEnInput.value = formattedEn;
                }
              }
              btn.textContent = originalText;
              btn.disabled = false;
            })
            .catch(err => {
              console.error("Reverse geocoding error:", err);
              btn.textContent = originalText;
              btn.disabled = false;
            });
          },
          error => {
            console.error("Branch geolocation error:", error);
            alert(currentLanguage === 'ge' 
              ? "GPS ლოკაციის დადგენა ვერ მოხერხდა." 
              : "Could not retrieve GPS coordinates.");
            btn.textContent = originalText;
            btn.disabled = false;
          }
        );
      } else {
        alert(currentLanguage === 'ge' ? "ბრაუზერს არ აქვს გეოლოკაციის მხარდაჭერა." : "Geolocation not supported by browser.");
        btn.textContent = originalText;
        btn.disabled = false;
      }
    }

    function openAddPlaceModal() {
      const modal = document.getElementById('add-place-modal');
      if (modal) {
        modal.classList.add('active');
        
        const draftForm=document.getElementById('wizard-data-form'),draftOwner=typeof currentUser!=='undefined'?String(currentUser?.id||'guest'):'guest';
        if(draftForm?.dataset.imvHasDraft==='1'&&draftForm.dataset.imvOwner===draftOwner){goToWizardStep(2);return;}
        if(draftForm)draftForm.dataset.imvHasDraft='0';
        const termsCheckbox = document.getElementById('terms-accept-checkbox');
        if (termsCheckbox) termsCheckbox.checked = false;
        toggleTermsAccept({ checked: false });
        
        const orgNameInput = document.getElementById('wizard-org-name');
        if (orgNameInput) orgNameInput.value = '';
        const contactNameInput = document.getElementById('wizard-contact-name');
        if (contactNameInput) contactNameInput.value = '';
        const contactPhoneInput = document.getElementById('wizard-contact-phone');
        if (contactPhoneInput) contactPhoneInput.value = '';
        const contactEmailInput = document.getElementById('wizard-contact-email');
        if (contactEmailInput) contactEmailInput.value = '';
        
        const container = document.getElementById('wizard-addresses-container');
        if (container) {
          container.innerHTML = '';
          addressItemCount = 0;
          addNewAddressItem();
        }

        goToWizardStep(1);
      }
    }

    function closeAddPlaceModal(e) {
      if (e) e.preventDefault();
      const modal = document.getElementById('add-place-modal');
      if (modal) {
        modal.classList.remove('active');
      }
    }

    async function submitWizardForm(e) {
      e.preventDefault();

      const orgName = document.getElementById('wizard-org-name').value.trim();
      const contactName = document.getElementById('wizard-contact-name').value.trim();
      const contactPhone = document.getElementById('wizard-contact-phone').value.trim();
      const contactEmail = document.getElementById('wizard-contact-email').value.trim();

      const container = document.getElementById('wizard-addresses-container');
      const addressCards = container ? container.querySelectorAll('.address-item-card') : [];

      if (!orgName || !contactName || !contactPhone || !contactEmail) {
        const missing=['wizard-org-name','wizard-contact-name','wizard-contact-phone','wizard-contact-email'].find(id=>!document.getElementById(id).value.trim());window.imvFormError?.('wizard-data-form',missing,currentLanguage==='ge'?'შეავსე მონიშნული ველი.':'Complete the highlighted field.');
        return;
      }

      if (addressCards.length === 0) {
        alert(currentLanguage === 'ge' ? 'გთხოვთ დაამატოთ მინიმუმ ერთი მისამართი.' : 'Please add at least one address.');
        return;
      }

      const submitBtn = document.getElementById('btn-wizard-submit');
      const originalText = submitBtn.textContent;
      submitBtn.textContent = currentLanguage === 'ge' ? 'ამუშავებს...' : 'Processing...';
      submitBtn.disabled = true;

      const addresses = [];
      for (let i = 0; i < addressCards.length; i++) {
        const card = addressCards[i];
        const titleGe = card.querySelector('.branch-title-ge').value.trim();
        const titleEn = card.querySelector('.branch-title-en').value.trim();
        const addressGe = card.querySelector('.branch-address-ge').value.trim();
        const addressEn = card.querySelector('.branch-address-en').value.trim();
        const category = card.querySelector('.branch-category').value;
        const coordsInput = card.querySelector('.branch-coords');
        let coordsVal = coordsInput ? coordsInput.value.trim() : '';

        const features = [];
        if (card.querySelector('.branch-feat-ramp').checked) features.push('ramp');
        if (card.querySelector('.branch-feat-toilet').checked) features.push('toilet');
        if (card.querySelector('.branch-feat-parking').checked) features.push('parking');
        if (card.querySelector('.branch-feat-braille').checked) features.push('braille');

        if (!titleGe || !titleEn || !addressGe || !addressEn) {
          alert(currentLanguage === 'ge' ? `გთხოვთ შეავსოთ ფილიალი #${i+1}-ის ყველა ველი.` : `Please fill in all fields for branch #${i+1}.`);
          submitBtn.textContent = originalText;
          submitBtn.disabled = false;
          return;
        }

        let lat = 41.7151;
        let lng = 44.7828;

        if (coordsVal) {
          const parts = coordsVal.split(',');
          if (parts.length === 2) {
            const pLat = parseFloat(parts[0].trim());
            const pLng = parseFloat(parts[1].trim());
            if (!isNaN(pLat) && !isNaN(pLng)) {
              lat = pLat;
              lng = pLng;
            }
          }
        } else {
          // Geocode addressGE automatically if GPS wasn't clicked
          try {
            const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(addressGe)}&countrycodes=ge&limit=1`;
            const res = await fetch(url, { headers: { 'User-Agent': 'InclusionHub/1.0' } });
            const data = await res.json();
            if (Array.isArray(data) && data.length > 0) {
              lat = parseFloat(data[0].lat);
              lng = parseFloat(data[0].lon);
            }
          } catch (err) {
            console.error("Address geocoding error:", err);
          }
        }

        addresses.push({
          titleGE: titleGe,
          titleEN: titleEn,
          addressGE: addressGe,
          addressEN: addressEn,
          category: category,
          lat: lat,
          lng: lng,
          features: features,
          photo: null
        });
      }

      submitBtn.textContent = currentLanguage === 'ge' ? 'იგზავნება...' : 'Submitting...';

      fetch('submit_place_request.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          org_name: orgName,
          contact_name: contactName,
          contact_phone: contactPhone,
          contact_email: contactEmail,
          addresses: addresses
        })
      })
      .then(res => res.json())
      .then(data => {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;

        if (data.success) {
          document.getElementById('wizard-data-form').dataset.imvHasDraft='0';
          document.getElementById('invoice-branches-count').textContent = addresses.length + (currentLanguage === 'ge' ? ' ფილიალი' : ' branches');
          document.getElementById('invoice-total-amount').textContent = data.amount + ' GEL';
          document.getElementById('invoice-ref-code').textContent = wizardText('ინკლუზიური ბიზნეს-პარტნიორის წლიური მხარდაჭერა ', 'Inclusive business partner annual support ') + data.invoice_code;

          const today = new Date();
          const tomorrow = new Date(today);
          tomorrow.setDate(tomorrow.getDate() + 1);
          const nextYear = new Date(tomorrow);
          nextYear.setFullYear(nextYear.getFullYear() + 1);

          const formatDate = (d) => {
            const day = String(d.getDate()).padStart(2, '0');
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const year = d.getFullYear();
            return `${day}.${month}.${year}`;
          };

          const rangeText = `${formatDate(tomorrow)} - ${formatDate(nextYear)}`;
          const periodEl = document.getElementById('invoice-period-range');
          if (periodEl) periodEl.textContent = rangeText;

          const printBtn = document.getElementById('btn-download-invoice');
          if (printBtn) {
            printBtn.setAttribute('href', `print_invoice.php?code=${data.invoice_code}`);
          }

          goToWizardStep(3);
        } else {
          alert(data.error || (currentLanguage === 'ge' ? 'შეცდომა განაცხადის გაგზავნისას' : 'Error submitting request'));
        }
      })
      .catch(err => {
        console.error("UGC submit error:", err);
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
        alert(currentLanguage === 'ge' ? 'ქსელის შეცდომა განაცხადის გაგზავნისას' : 'Network error submitting request');
      });
    }

    // Expose wizard helpers globally
    window.openAddPlaceModal = openAddPlaceModal;
    window.closeAddPlaceModal = closeAddPlaceModal;
    window.toggleTermsAccept = toggleTermsAccept;
    window.goToWizardStep = goToWizardStep;
    window.addNewAddressItem = addNewAddressItem;
    window.removeAddressItem = removeAddressItem;
    window.getFormCoordsForBranch = getFormCoordsForBranch;
    window.submitWizardForm = submitWizardForm;
    window.toggleMobileView = toggleMobileView;
    window.toggleTheme = toggleTheme;
    window.toggleFeatureFilter = toggleFeatureFilter;
    window.selectCategory = selectCategory;
    window.updateFiltersBtnState = updateFiltersBtnState;
    window.getActiveCategory = () => activeCategory;
    window.getActiveFeatures = () => activeFeatures;

    // Toggle Mobile Views (List vs Map)
    function toggleMobileView(forceShowMap = null) {
      const sidebar = document.getElementById('sidebar');
      const toggleBtn = document.getElementById('mobile-toggle');
      const navToggleBtn = document.getElementById('mobile-nav-toggle');

      if (forceShowMap !== true && !isMobileListView &&
          (document.getElementById('auth-modal')?.classList.contains('active') ||
           document.getElementById('drawer-view-auth')?.classList.contains('active'))) {
        if (typeof closeAuthModal === 'function') closeAuthModal();
        if (typeof switchDrawerView === 'function') switchDrawerView('places', { source: 'mobile-list' });
      }
      
      if (forceShowMap !== null) {
        isMobileListView = !forceShowMap;
      } else {
        isMobileListView = !isMobileListView;
      }

      if (isMobileListView) {
        document.querySelectorAll('.drawer-view.mobile-dock-window-open').forEach(view => view.classList.remove('mobile-dock-window-open'));
        if (typeof closeCabinetModal === 'function') closeCabinetModal();
        if (typeof switchDrawerView === 'function') switchDrawerView('places', { source: 'mobile-list' });
        document.querySelector('.desktop-left-column')?.classList.remove('drawer-closed');
        if (typeof closeMobileVolunteerPreview === 'function') closeMobileVolunteerPreview();
        sidebar.classList.remove('maps-hidden');
        requestAnimationFrame(() => revealSelectedPlaceCard());
        if (toggleBtn) {
          toggleBtn.innerHTML = `
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>
            <span id="txt-mobile-toggle">${t[currentLanguage].viewMap}</span>
          `;
        }
        if (navToggleBtn && !navToggleBtn.querySelector('.imv-dock-icon-static')) {
          navToggleBtn.innerHTML = `
            <div class="mobile-nav-icon">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>
            </div>
            <span class="mobile-nav-label">${currentLanguage === 'ge' ? 'რუკა' : 'Map'}</span>
          `;
        }
      } else {
        sidebar.classList.add('maps-hidden');
        if (typeof currentDrawerView !== 'undefined' && currentDrawerView === 'places') document.querySelector('.desktop-left-column')?.classList.add('drawer-closed');
        if (toggleBtn) {
          toggleBtn.innerHTML = `
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 9h22M1 4h22M1 14h22M1 19h22"/></svg>
            <span id="txt-mobile-toggle">${t[currentLanguage].viewList}</span>
          `;
        }
        if (navToggleBtn && !navToggleBtn.querySelector('.imv-dock-icon-static')) {
          navToggleBtn.innerHTML = `
            <div class="mobile-nav-icon">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M1 9h22M1 4h22M1 14h22M1 19h22"/></svg>
            </div>
            <span class="mobile-nav-label">${currentLanguage === 'ge' ? 'სია' : 'List'}</span>
          `;
        }
        // Recalculate map size since it was hidden
        setTimeout(() => {
          if (map && map.resize) map.resize();
        }, 100);
      }
    }

    
