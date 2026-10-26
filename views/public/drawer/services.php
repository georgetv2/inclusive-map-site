<!-- View 6: Hub Services Drawer View -->
      <div class="drawer-view" id="drawer-view-hub">
        <div class="drawer-view-scroll">
          <div class="drawer-section-card">
            <div class="drawer-section-title">
              <span class="material-symbols-rounded" aria-hidden="true" style="font-size: 20px; vertical-align: middle;">public</span>
              <h4><?php echo $is_en ? 'Inclusive Hub Ecosystem' : 'ინკლუზიური ჰაბის ეკოსისტემა'; ?></h4>
            </div>
            <p class="drawer-section-desc"><?php echo $is_en ? 'Explore our digital tools and certified services designed for inclusion and equality.' : 'გაეცანით ჩვენს ინოვაციურ სერვისებს, შექმნილს თანაბარი შესაძლებლობებისთვის.'; ?></p>
          </div>

          <div class="drawer-hub-cards-list">
            <a href="#" onclick="openHubPortalLink(event, '/accessibility-calculator');" class="drawer-hub-card">
              <div class="drawer-hub-icon-box hub-blue"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 24px;">account_balance</span></div>
              <div class="drawer-hub-content">
                <div class="drawer-hub-title"><?php echo $is_en ? 'Building Audit & Calculator' : 'შენობის აუდიტი და კალკულატორი'; ?></div>
                <div class="drawer-hub-desc"><?php echo $is_en ? 'Calculate compliance with national & international accessibility standards.' : 'შეაფასეთ ობიექტის შესაბამისობა ეროვნულ და საერთაშორისო სტანდარტებთან.'; ?></div>
              </div>
              <div class="drawer-hub-arrow"><span class="material-symbols-rounded" aria-hidden="true">arrow_outward</span></div>
            </a>

            <a href="#" onclick="openHubPortalLink(event, '/workplace-planner');" class="drawer-hub-card">
              <div class="drawer-hub-icon-box hub-indigo"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 24px;">work</span></div>
              <div class="drawer-hub-content">
                <div class="drawer-hub-title"><?php echo $is_en ? 'Workplace Planner' : 'სამუშაო სივრცის დამგეგმავი'; ?></div>
                <div class="drawer-hub-desc"><?php echo $is_en ? 'Guidelines to adapt physical and digital workspaces for employees with disabilities.' : 'ადაპტირებული სამუშაო გარემოს შექმნა შშმ თანამშრომლებისთვის.'; ?></div>
              </div>
              <div class="drawer-hub-arrow"><span class="material-symbols-rounded" aria-hidden="true">arrow_outward</span></div>
            </a>

            <a href="#" onclick="openHubPortalLink(event, '/play-wizard');" class="drawer-hub-card">
              <div class="drawer-hub-icon-box hub-orange"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 24px;">extension</span></div>
              <div class="drawer-hub-content">
                <div class="drawer-hub-title"><?php echo $is_en ? 'Inclusive Activities Wizard' : 'ინკლუზიური აქტივობების გზამკვლევი'; ?></div>
                <div class="drawer-hub-desc"><?php echo $is_en ? 'Discover adapted games, sports, and educational leisure.' : 'აღმოაჩინეთ ადაპტირებული თამაშები, სპორტი და აქტივობები.'; ?></div>
              </div>
              <div class="drawer-hub-arrow"><span class="material-symbols-rounded" aria-hidden="true">arrow_outward</span></div>
            </a>

            <a href="#" onclick="openHubPortalLink(event, '/quizzes-certificates');" class="drawer-hub-card">
              <div class="drawer-hub-icon-box hub-green"><span class="material-symbols-rounded" aria-hidden="true" style="font-size: 24px;">school</span></div>
              <div class="drawer-hub-content">
                <div class="drawer-hub-title"><?php echo $is_en ? 'Online Academy & Certificates' : 'ონლაინ აკადემია და სერტიფიკატები'; ?></div>
                <div class="drawer-hub-desc"><?php echo $is_en ? 'Interactive courses on respectful communication and disability etiquette.' : 'ონლაინ კურსები შშმ პირებთან ეთიკურ და სწორ კომუნიკაციაზე.'; ?></div>
              </div>
              <div class="drawer-hub-arrow"><span class="material-symbols-rounded" aria-hidden="true">arrow_outward</span></div>
            </a>

            <a href="#" onclick="openHubPortalLink(event, '/sign-language');" class="drawer-hub-card">
              <div class="drawer-hub-icon-box hub-purple"><span class="a11y-icon" aria-hidden="true" style="font-size: 24px;" data-a11y-icon="hands-asl-interpreting"></span></div>
              <div class="drawer-hub-content">
                <div class="drawer-hub-title"><?php echo $is_en ? 'Sign Language Interactive Hub' : 'ჟესტური ენის შემსწავლელი ჰაბი'; ?></div>
                <div class="drawer-hub-desc"><?php echo $is_en ? 'Learn Georgian Sign Language with interactive video lessons.' : 'ისწავლეთ ქართული ჟესტების ენა ინტერაქციული გაკვეთილებით.'; ?></div>
              </div>
              <div class="drawer-hub-arrow"><span class="material-symbols-rounded" aria-hidden="true">arrow_outward</span></div>
            </a>

            <a href="#" onclick="openHubPortalLink(event, '/braille-learning');" class="drawer-hub-card">
              <div class="drawer-hub-icon-box hub-rose">⠃</div>
              <div class="drawer-hub-content">
                <div class="drawer-hub-title"><?php echo $is_en ? 'Braille Script Trainer' : 'ბრაილის შრიფტის ტრენაჟორი'; ?></div>
                <div class="drawer-hub-desc"><?php echo $is_en ? 'Interactive Georgian Braille alphabet and tactile writing practice.' : 'ქართული ბრაილის ანბანი და ტაქტილური კითხვის პრაქტიკა.'; ?></div>
              </div>
              <div class="drawer-hub-arrow"><span class="material-symbols-rounded" aria-hidden="true">arrow_outward</span></div>
            </a>
          </div>
        </div>
      </div>

      