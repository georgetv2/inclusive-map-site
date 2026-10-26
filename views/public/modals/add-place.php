<?php $businessAnnualFee = $siteSettings['business']['annual_fee'] ?? 35; ?>
<!-- Add Place Modal Overlay -->
  <div class="modal-overlay" id="add-place-modal" onclick="closeAddPlaceModal(event)">
    <div class="modal-content" onclick="event.stopPropagation()" style="max-width: 650px;">
      <div class="modal-header" style="border-bottom: 1px solid var(--border); padding-bottom: 16px;">
        <h3 class="modal-title" id="txt-modal-title" style="font-family: var(--font-firago); font-weight: 500; color: var(--heading);"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 22px; vertical-align: middle; margin-right: 4px;">domain</span> <?php echo $is_en ? 'Add Organization and Branches' : 'ობიექტის და ფილიალების დამატება'; ?></h3>
        <button class="modal-close-btn" onclick="closeAddPlaceModal(event)" aria-label="<?php echo $is_en ? 'Close' : 'დახურვა'; ?>">&times;</button>
      </div>
      
      <!-- Wizard Progress Indicators -->
      <div class="wizard-steps-container" style="margin-top: 20px;">
        <div class="wizard-progress-bar">
          <div id="wizard-progress-line" class="wizard-progress-line" style="width: 0%;"></div>
        </div>
        <div class="wizard-step-node active" id="step-node-1">1</div>
        <div class="wizard-step-node" id="step-node-2">2</div>
        <div class="wizard-step-node" id="step-node-3">3</div>
      </div>

      <!-- Slide 1: Terms and Conditions -->
      <div class="wizard-slide active" id="wizard-slide-1">
        <h4 style="font-family: var(--font-firago); font-weight: 500; margin-bottom: 12px; color: var(--heading);"><?php echo $is_en ? 'Terms and Conditions' : 'წესები და პირობები'; ?></h4>
        <div class="terms-box" style="font-family: var(--font-firago); line-height: 1.6; font-size: 0.9rem; max-height: 250px; overflow-y: auto; padding: 12px; border: none; border-radius: 8px; margin-bottom: 15px;">
          <p><span><?php echo $is_en ? 'Why add your organization to the Inclusive Map?' : 'რატომ უნდა დაამატოთ თქვენი ორგანიზაცია ინკლუზიურ რუკაზე?'; ?></span></p>
          <p style="margin-top: 8px;"><?php echo $is_en ? 'Our map is a vital guide for persons with disabilities. By adding your venue, you enhance corporate social responsibility, welcome new customers, and champion equal accessibility.' : 'ჩვენი რუკა წარმოადგენს უმნიშვნელოვანეს გზამკვლევს შშმ პირებისთვის. ობიექტის დამატებით თქვენ ზრდით თქვენი ბრენდის სოციალურ პასუხისმგებლობას, უზრუნველყოფთ ახალი მომხმარებლების მოზიდვას და აჩვენებთ საზოგადოებას, რომ მხარს უჭერთ თანაბარ უფლებებსა და ინკლუზიურ გარემოს.'; ?></p>
          
          <p style="margin-top: 12px;"><span><?php echo $is_en ? 'Companion Support Service:' : 'მეგზურის (Companion) მხარდაჭერის სერვისი:'; ?></span></p>
          <p style="margin-top: 4px;"><?php echo $is_en ? 'Registered venues can be selected in our volunteer companion service. Persons with disabilities can request companion assistance to visit your address safely and comfortably.' : 'რუკაზე რეგისტრირებული ობიექტები ხელმისაწვდომია ჩვენი მოხალისე მეგზურების სერვისისთვის. ეს ნიშნავს, რომ შშმ პირს, რომელსაც სურს თქვენს ობიექტში მოსვლა, შეუძლია მოითხოვოს მოხალისე მეგზურის თანხლება, რომელიც დაეხმარება მას თქვენს მისამართზე მოსვლასა და ტრანსპორტირებაში, სერვისი ხელმისაწვდომია არამხოლოდ ფიზიკური გადაადგილებისა თუ ასისტენციისთვის, არამედ უბრალოდ კომუნიკაციის და სოციალიზაციისთვის.'; ?></p>
          
          <p style="margin-top: 12px;"><span><?php echo $is_en ? 'Annual Support Fee:' : 'წლიური საფასური და მხარდაჭერა:'; ?></span></p>
          <p style="margin-top: 4px;"><?php echo $is_en ? 'Placing business branches on the map involves a symbolic fee of ' . htmlspecialchars((string)$businessAnnualFee) . ' GEL / year, regardless of the number of branches. 100% of proceeds support NGO accessibility initiatives and volunteer companion logistics.' : 'ორგანიზაციის მიერ რუკაზე ფილიალების განთავსება ითვალისწინებს წლიურ საფასურს. მიუხედავად იმისა, თუ რამდენ მისამართს ან ფილიალს ამატებთ თქვენი ორგანიზაციისთვის, <span>ჯამური საფასური შეადგენს წელიწადში ფიქსირებულ ' . htmlspecialchars((string)$businessAnnualFee) . ' ლარს (' . htmlspecialchars((string)$businessAnnualFee) . ' ლარი / წელიწადში)</span>. ეს სიმბოლური თანხა სრულად მოხმარდება ჩვენი არასამთავრობო ორგანიზაციის სოციალურ პროექტებს, შშმ პირების ინტეგრაციასა და მეგზურის სერვისის მხარდაჭერას.'; ?></p>
          
          <ul style="margin-left: 20px; margin-top: 10px; list-style-type: disc; padding-left: 10px;">
            <li><?php echo $is_en ? 'Payment is made via <span>Bank Transfer</span> using the unique invoice reference number.' : 'გადახდა ხორციელდება <span>საბანკო გადმორიცხვით</span>, ინვოისის უნიკალური ნომრის მითითებით.'; ?></li>
            <li><?php echo $is_en ? 'An invoice will be automatically emailed to you and available for direct download upon completion.' : 'თქვენს საკონტაქტო ელ-ფოსტაზე ავტომატურად გამოიგზავნება ინვოისი, რომლის ჩამოტვირთვაც ასევე შეგიძლიათ განაცხადის დასრულებისთანავე.'; ?></li>
            <li><?php echo $is_en ? 'Objects appear on the map within <span>24 hours</span> following payment confirmation and verification.' : 'ობიექტები რუკაზე გამოჩნდება თანხის ასახვიდან და ადმინისტრატორის მიერ მონაცემების გადამოწმებიდან <span>24 საათის განმავლობაში</span>.'; ?></li>
            <li><?php echo $is_en ? 'You are responsible for the accuracy of the accessibility features provided.' : 'თქვენ პასუხისმგებელი ხართ თქვენ მიერ მონიშნული ადაპტაციის პირობების სისწორეზე.'; ?></li>
          </ul>
        </div>
        
        <div class="form-group" style="margin-bottom: 24px;">
          <label class="checkbox-label" style="display: flex; align-items: center; gap: 8px; font-weight: 400; cursor: pointer; font-size: 0.9rem; user-select: none;">
            <input type="checkbox" id="terms-accept-checkbox" onchange="toggleTermsAccept(this)" style="width: 18px; height: 18px; cursor: pointer;"> 
            <span><?php echo $is_en ? 'I agree to the Terms and Conditions' : 'ვეთანხმები წესებს და პირობებს'; ?></span>
          </label>
        </div>

        <div class="form-actions" style="margin-top: 20px; border-top: 1px solid var(--border); padding-top: 16px;">
          <button type="button" class="btn-action btn-action-secondary" onclick="closeAddPlaceModal(event)"><?php echo $is_en ? 'Cancel' : 'გაუქმება'; ?></button>
          <button type="button" class="btn-action btn-action-primary" id="btn-wizard-next-1" onclick="goToWizardStep(2)" disabled style="opacity: 0.5;"><?php echo $is_en ? 'Next &rarr;' : 'შემდეგი &rarr;'; ?></button>
        </div>
      </div>

      <!-- Slide 2: Data Input -->
      <div class="wizard-slide" id="wizard-slide-2">
        <form id="wizard-data-form" onsubmit="submitWizardForm(event)">
          <!-- Organization info -->
          <h4 style="font-family: var(--font-firago); font-weight: 500; margin-bottom: 12px; color: var(--heading); border-bottom: 1px dashed var(--border); padding-bottom: 4px;"><?php echo $is_en ? '1. Organization Information' : '1. ორგანიზაციის მონაცემები'; ?></h4>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 20px;">
            <div class="form-group">
              <label for="wizard-org-name" style="font-size: 0.78rem; font-weight: 500;"><?php echo $is_en ? 'Organization Name *' : 'ორგანიზაციის სახელი *'; ?></label>
              <input type="text" id="wizard-org-name" class="form-control" required placeholder="<?php echo $is_en ? 'e.g. Bank of Georgia' : 'მაგ. თიბისი ბანკი'; ?>">
            </div>
            <div class="form-group">
              <label for="wizard-contact-name" style="font-size: 0.78rem; font-weight: 500;"><?php echo $is_en ? 'Contact Person *' : 'საკონტაქტო პირი *'; ?></label>
              <input type="text" id="wizard-contact-name" class="form-control" required placeholder="<?php echo $is_en ? 'e.g. George Kalandadze' : 'მაგ. გიორგი კალანდაძე'; ?>">
            </div>
            <div class="form-group">
              <label for="wizard-contact-phone" style="font-size: 0.78rem; font-weight: 500;"><?php echo $is_en ? 'Phone Number *' : 'ტელეფონი *'; ?></label>
              <input type="tel" id="wizard-contact-phone" class="form-control" required placeholder="<?php echo $is_en ? 'e.g. 599123456' : 'მაგ. 599123456'; ?>">
            </div>
            <div class="form-group">
              <label for="wizard-contact-email" style="font-size: 0.78rem; font-weight: 500;"><?php echo $is_en ? 'Email *' : 'ელ-ფოსტა *'; ?></label>
              <input type="email" id="wizard-contact-email" class="form-control" required placeholder="<?php echo $is_en ? 'e.g. info@company.ge' : 'მაგ. info@company.ge'; ?>">
            </div>
          </div>

          <!-- Branches info -->
          <h4 style="font-family: var(--font-firago); font-weight: 500; margin-bottom: 12px; color: var(--heading); border-bottom: 1px dashed var(--border); padding-bottom: 4px;"><?php echo $is_en ? '2. Branches & Addresses' : '2. ფილიალები / მისამართები'; ?></h4>
          
          <div id="wizard-addresses-container">
            <!-- Dynamic Address Item Cards will be appended here -->
          </div>

          <button type="button" class="btn-add-address" onclick="addNewAddressItem()" style="margin-bottom: 20px;">
            <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 17px; vertical-align: middle; margin-right: 4px;">add_circle</span> <?php echo $is_en ? 'Add Another Branch / Address' : 'კიდევ ერთი ფილიალის / მისამართის დამატება'; ?>
          </button>

          <div class="form-actions" style="margin-top: 20px; border-top: 1px solid var(--border); padding-top: 16px;">
            <button type="button" class="btn-action btn-action-secondary" onclick="goToWizardStep(1)"><?php echo $is_en ? '&larr; Back' : '&larr; უკან'; ?></button>
            <button type="submit" class="btn-action btn-action-primary" id="btn-wizard-submit"><?php echo $is_en ? 'Submit & Generate Invoice &rarr;' : 'გაგზავნა და ინვოისი &rarr;'; ?></button>
          </div>
        </form>
      </div>

      <!-- Slide 3: Invoice & Payment -->
      <div class="wizard-slide" id="wizard-slide-3">
        <div id="wizard-invoice-dynamic-mount"></div>
      </div>
      

    </div>
  </div>

  