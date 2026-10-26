<!-- Shared accessibility review, used from the map, venue details and missions. -->
<div class="modal-overlay" id="review-modal" role="dialog" aria-modal="true" aria-labelledby="txt-review-modal-title" onclick="if(event.target===this)closeReviewModal(event)">
 <div class="modal-content place-review-panel" onclick="event.stopPropagation()">
  <div class="modal-header"><h3 id="txt-review-modal-title"><?php echo $is_en?'Rate accessibility':'ხელმისაწვდომობის შეფასება'; ?></h3><button type="button" class="modal-close-btn" onclick="closeReviewModal(event)" aria-label="<?php echo $is_en?'Close':'დახურვა'; ?>">×</button></div>
  <label id="review-mission-places-field" hidden><span id="review-mission-places-label"></span><select id="review-mission-places"></select></label>
  <h4 id="review-place-title"></h4><div id="place-review-summary" class="place-review-summary" aria-live="polite"></div>
  <p id="place-review-hint" class="place-review-hint"><?php echo $is_en?'Rate only what you used or saw. Unknown answers do not lower the score.':'შეაფასე მხოლოდ ის, რაც ნახე ან გამოიყენე. უცნობი პასუხი ქულას არ ამცირებს.'; ?></p>
  <form id="review-form" onsubmit="submitReview(event)">
  <?php foreach(['ramp'=>['შესასვლელი და პანდუსი','Entrance and ramp'],'toilet'=>['საპირფარეშო','Restroom'],'space'=>['შიდა სივრცე','Interior'],'staff'=>['პერსონალის დახმარება','Staff assistance'],'parking'=>['შშმპ პარკირება','Accessible parking']] as $key=>$label): ?>
   <fieldset class="place-review-question" data-review-criterion="<?= $key ?>"><legend id="txt-review-<?= $key ?>-label"><?= $label[$is_en?1:0] ?></legend><div class="review-options">
    <?php foreach(['yes'=>1,'hard'=>0,'no'=>-1,'unknown'=>'unknown'] as $suffix=>$value): ?><label class="review-option-label"><input type="radio" name="review-<?= $key ?>" value="<?= $value ?>" <?= $suffix==='unknown'?'checked':'' ?>><span class="review-option-btn"><span id="txt-opt-<?= $key ?>-<?= $suffix ?>"><?php echo $is_en?(['yes'=>'Good','hard'=>'Difficult','no'=>'Could not use','unknown'=>'Not used / unknown'][$suffix]):(['yes'=>'კომფორტულია','hard'=>'რთულია','no'=>'ვერ გამოვიყენე','unknown'=>'არ ვიცი / არ გამომიყენებია'][$suffix]); ?></span></span></label><?php endforeach; ?>
   </div></fieldset>
  <?php endforeach; ?>
   <p id="place-review-status" role="status" aria-live="polite"></p><div class="form-actions"><button type="button" class="btn-action btn-action-secondary" onclick="closeReviewModal(event)" id="txt-review-cancel-btn"><?php echo $is_en?'Cancel':'გაუქმება'; ?></button><button type="submit" class="btn-action btn-action-primary" id="txt-review-submit-btn"><?php echo $is_en?'Save review':'შეფასების შენახვა'; ?></button></div>
   <button type="button" id="place-review-delete" onclick="deletePlaceReview()" hidden><?php echo $is_en?'Delete my review':'ჩემი შეფასების წაშლა'; ?></button>
  </form>
      <details class="review-photo-section">
        <summary id="review-photo-title"><?php echo $is_en ? 'Add an accessibility photo' : 'დაამატეთ ადაპტაციის ფოტო'; ?></summary>
        <p id="review-photo-description"><?php echo $is_en ? 'Optional. Send the photo separately; it appears after admin approval.' : 'არასავალდებულოა. ფოტო ცალკე გაგზავნეთ; გამოჩნდება ადმინის დამტკიცების შემდეგ.'; ?></p>
        <form id="review-photo-form" class="place-details-upload" onsubmit="submitPlacePhoto(event, Number(this.dataset.placeId)); return false;">
          <label class="review-photo-field-label" for="review-photo-category"><?php echo $is_en ? 'What does the photo show?' : 'რას აჩვენებს ფოტო?'; ?></label>
          <select id="review-photo-category" name="category" required aria-label="<?php echo $is_en ? 'Photo category' : 'ფოტოს კატეგორია'; ?>">
            <option value="entrance"><?php echo $is_en ? 'Entrance and ramp' : 'შესასვლელი და პანდუსი'; ?></option>
            <option value="interior"><?php echo $is_en ? 'Interior' : 'შიდა სივრცე'; ?></option>
            <option value="restroom"><?php echo $is_en ? 'Restroom' : 'სველი წერტილი'; ?></option>
            <option value="parking"><?php echo $is_en ? 'Parking' : 'პარკინგი'; ?></option>
          </select>
          <div id="review-photo-dropzone" class="review-photo-dropzone" role="button" tabindex="0" aria-label="<?php echo $is_en ? 'Choose or drop a photo' : 'აირჩიეთ ან გადმოიტანეთ ფოტო'; ?>">
            <span class="material-symbols-rounded review-photo-icon" aria-hidden="true">add_photo_alternate</span>
            <strong id="review-photo-drop-title"><?php echo $is_en ? 'Drop a photo here' : 'გადმოიტანეთ ფოტო აქ'; ?></strong>
            <span id="review-photo-drop-hint"><?php echo $is_en ? 'or choose a file' : 'ან აირჩიეთ ფაილი'; ?></span>
            <div class="review-photo-pick-actions">
              <button type="button" id="review-photo-pick-btn"><?php echo $is_en ? 'Choose photo' : 'აირჩიეთ ფოტო'; ?></button>
              <button type="button" id="review-photo-camera-btn"><?php echo $is_en ? 'Take photo' : 'გადაიღეთ ფოტო'; ?></button>
            </div>
            <div id="review-photo-preview" class="review-photo-preview" hidden><img alt=""><span></span></div>
          </div>
          <input id="review-photo-picker" type="file" name="photo" accept="image/*" multiple hidden>
          <input id="review-photo-camera" type="file" accept="image/*" capture="environment" hidden>
          <label class="place-details-rights"><input type="checkbox" name="rights_confirmed" value="1" required> <span id="review-photo-rights"><?php echo $is_en ? 'I may share this photo' : 'ამ ფოტოს გაზიარების უფლება მაქვს'; ?></span></label>
          <button type="submit" id="review-photo-submit"><?php echo $is_en ? 'Send photo' : 'ფოტოს გაგზავნა'; ?></button>
          <small id="review-photo-limit"><?php echo $is_en ? 'Up to 3 photos, 10 MB each. Photos are optimized automatically.' : 'მაქსიმუმ 3 ფოტო, თითოეული 10 მბ-მდე. ფოტოები ავტომატურად შემცირდება.'; ?></small>
          <span class="place-details-upload-status" role="status"></span>
        </form>
      </details>
    </div>
  </div>

  
