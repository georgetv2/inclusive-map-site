<div class="scanner-modal-overlay" id="volunteer-review-modal" role="dialog" aria-modal="true" aria-labelledby="volunteer-review-modal-title" hidden>
 <div class="scanner-modal-content vr-panel vr-review-panel">
  <div class="scanner-header"><h3 id="volunteer-review-modal-title"><?php echo $is_en?'Rate your volunteer':'შეაფასეთ მოხალისე'; ?></h3><button type="button" class="scanner-close" onclick="closeVolunteerReviewModal()" aria-label="<?php echo $is_en?'Close':'დახურვა'; ?>">×</button></div>
  <div class="vr-journey-intro">
   <div class="vr-journey-kicker"><span class="vr-journey-pin" aria-hidden="true"></span><?php echo $is_en?'A JOURNEY, TOGETHER':'ერთად გავლილი გზა'; ?></div>
   <h4><?php echo $is_en?'Your experience<br>makes the next journey better.':'შენი გამოცდილება<br>შემდეგ გზას უკეთესს ხდის.'; ?></h4>
   <svg class="vr-journey-line" viewBox="0 0 480 74" fill="none" aria-hidden="true"><path d="M8 48H150C177 48 173 16 208 16H278C312 16 305 48 336 48H470" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 6"/><circle cx="8" cy="48" r="5" fill="currentColor"/><circle cx="242" cy="16" r="5" fill="currentColor"/><circle cx="470" cy="48" r="7" fill="#ff891c" stroke="white" stroke-width="3"/></svg>
   <div class="vr-journey-stops"><span><?php echo $is_en?'Meeting':'შეხვედრა'; ?></span><span><?php echo $is_en?'Assistance':'დახმარება'; ?></span><strong><?php echo $is_en?'Your voice':'შენი შეფასება'; ?></strong></div>
  </div>
  <form id="volunteer-review-form" onsubmit="submitVolunteerReview(event)">
   <input type="hidden" id="volunteer-review-request-id"><input type="hidden" id="volunteer-review-volunteer-id">
   <p><?php echo $is_en?'How would you rate the assistance you received?':'როგორ შეაფასებ მიღებულ დახმარებას?'; ?></p>
   <fieldset class="vr-stars"><legend class="vr-sr"><?php echo $is_en?'Overall rating, 1–5 stars':'საერთო შეფასება, 1–5 ვარსკვლავი'; ?></legend>
   <?php for($star=1;$star<=5;$star++): ?><label><input type="radio" name="overall" value="<?= $star ?>" required onchange="setVolunteerRatingStars(<?= $star ?>)"><span aria-hidden="true">★</span><small aria-hidden="true"><?= $star ?></small><span class="vr-sr"><?= $star ?> / 5</span></label><?php endfor; ?>
   </fieldset><p id="vr-rating-caption" class="vr-rating-caption" aria-live="polite"><?php echo $is_en?'Choose your rating':'აირჩიე შენი შეფასება'; ?></p><input type="hidden" id="volunteer-review-rating-value" value="0">
   <details class="vr-criteria"><summary><?php echo $is_en?'A few more details (optional)':'რამდენიმე დამატებითი დეტალი (არასავალდებულო)'; ?></summary>
   <?php foreach(['respect'=>['ითვალისწინებდა ჩემს მითითებებს და პატივისცემით ურთიერთობდა','Respected me and followed my instructions'],'communication'=>['გასაგებად მაწვდიდა ინფორმაციას','Communicated clearly'],'agreement'=>['შეასრულა შეთანხმება','Kept our agreement'],'comfort'=>['დახმარებისას თავს კომფორტულად ვგრძნობდი','I felt comfortable with the assistance']] as $key=>$labels): ?>
   <label class="vr-question"><?= htmlspecialchars($labels[$is_en?1:0]) ?><select name="criteria[<?= $key ?>]"><option value=""><?php echo $is_en?'Choose (optional)':'აირჩიე (არასავალდებულო)'; ?></option><?php foreach(['yes'=>['დიახ','Yes'],'partly'=>['ნაწილობრივ','Partly'],'no'=>['არა','No'],'na'=>['არ ეხება','Not applicable']] as $value=>$answer): ?><option value="<?= $value ?>"><?= $answer[$is_en?1:0] ?></option><?php endforeach; ?></select></label><?php endforeach; ?>
   </details>
   <label class="vr-question" for="volunteer-review-comment"><?php echo $is_en?'Comment (optional)':'კომენტარი (არასავალდებულო)'; ?></label><textarea id="volunteer-review-comment" rows="3" maxlength="2000"></textarea>
   <p class="vr-note"><?php echo $is_en?'Your name and photo are hidden publicly. Administrators can identify you; the volunteer may recognize the situation. Your comment is public: leave out personal and medical details.':'საჯაროდ შენი სახელი და ფოტო დამალულია. ადმინისტრაცია ავტორს ხედავს; მოხალისემ შემთხვევა შესაძლოა ამოიცნოს. კომენტარი საჯაროა — არ მიუთითო პირადი ან სამედიცინო ინფორმაცია.'; ?></p>
   <p id="vr-submit-status" role="status" aria-live="polite"></p><button type="submit" id="btn-review-submit" class="scanner-btn scanner-btn-primary"><?php echo $is_en?'Submit review':'შეფასების გაგზავნა'; ?></button>
   <button type="button" class="vr-link" onclick="openVolunteerPrivateFeedback(document.getElementById('volunteer-review-request-id').value)"><?php echo $is_en?'Report a problem privately':'პრობლემის კონფიდენციალურად შეტყობინება'; ?></button>
   <button type="button" class="vr-link" onclick="dismissVolunteerReviewReminder()"><?php echo $is_en?'Do not remind me about this mission':'ამ მისიაზე აღარ შემახსენო'; ?></button>
  </form>
 </div>
</div>
