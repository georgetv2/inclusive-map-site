<!-- View: Saved Places Drawer View -->
      <div class="drawer-view" id="drawer-view-saved">
        <div class="drawer-view-scroll">
          <div style="padding: 14px 16px;">
            <div style="display: flex; justify-content: flex-end;">
              <button type="button" class="btn-clear-saved" onclick="clearAllSavedPlaces()" id="btn-clear-saved" style="background: none; border: none; color: #ef4444; font-size: 0.74rem; font-weight: 500; cursor: pointer; display: none; margin-bottom: 12px;">
                <?php echo $is_en ? 'Clear All' : 'ყველას წაშლა'; ?>
              </button>
            </div>
            <div id="drawer-saved-places-list" class="places-list" style="display: flex; flex-direction: column; gap: 8px;">
              <!-- Loaded dynamically by renderSavedPlacesList() -->
            </div>
          </div>
        </div>
      </div>

      
