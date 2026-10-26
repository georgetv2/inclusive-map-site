<!-- App Wrapper -->
  <div class="app-container">
    
    <!-- Left Column Wrapper (Becomes single floating card on desktop, display:contents on mobile) -->
    <div class="desktop-left-column">
      <script>
        if (document.getElementById('apple-desktop-rail')?.classList.contains('collapsed')) {
          document.currentScript.parentElement.classList.add('rail-collapsed');
        }
      </script>
      
      <!-- Drawer Header (Desktop Only) -->
      <div class="drawer-header" id="drawer-main-header">
        <div class="drawer-header-left">
          <span class="drawer-header-icon" id="drawer-header-icon"><span class="material-symbols-rounded" aria-hidden="true">location_on</span></span>
          <h3 class="drawer-header-title" id="drawer-header-title"><?php echo $is_en ? 'Accessible places' : 'შშმ პირთათვის ადაპტირებული ობიექტები'; ?></h3>
        </div>
        <div class="drawer-header-actions">
        <button type="button" id="drawer-expand-btn" class="drawer-header-close-btn drawer-header-expand-btn" onclick="togglePlacesDrawerSize()" title="<?php echo $is_en ? 'Expand places' : 'სიის გადიდება'; ?>" aria-label="<?php echo $is_en ? 'Expand places' : 'სიის გადიდება'; ?>" aria-pressed="false" data-expand-label="<?php echo $is_en ? 'Expand places' : 'სიის გადიდება'; ?>" data-restore-label="<?php echo $is_en ? 'Restore places' : 'სიის დაპატარავება'; ?>">
          <svg class="drawer-expand-icon" aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M21 3l-7 7M9 21H3v-6M3 21l7-7"></path></svg>
        </button>
        <button class="drawer-header-close-btn" onclick="togglePlacesDrawer(false)" title="<?php echo $is_en ? 'Close Drawer' : 'დახურვა'; ?>" aria-label="Close">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
        </div>
      </div>

      <?php include __DIR__ . '/drawer/places.php'; ?>
<?php include __DIR__ . '/drawer/tourism.php'; ?>
<?php include __DIR__ . '/drawer/statistics.php'; ?>
<?php include __DIR__ . '/drawer/saved.php'; ?>
<?php include __DIR__ . '/drawer/filters.php'; ?>
<?php include __DIR__ . '/drawer/navigation-companion.php'; ?>
<?php include __DIR__ . '/drawer/scanner.php'; ?>
<?php include __DIR__ . '/drawer/assistant.php'; ?>
<?php include __DIR__ . '/drawer/auth.php'; ?>
<?php include __DIR__ . '/drawer/cabinet.php'; ?>
<div class="drawer-view" id="drawer-view-public-profile">
  <div class="public-person-mobile-header"><strong><?php echo $is_en ? 'Public profile' : 'საჯარო პროფილი'; ?></strong><button type="button" onclick="closePublicProfileModal()" aria-label="<?php echo $is_en ? 'Close profile' : 'პროფილის დახურვა'; ?>"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6 6 12 12M6 18 18 6"/></svg><span class="public-person-return-label"></span></button></div>
  <button type="button" class="public-person-origin-back" onclick="closePublicProfileModal()"><?php echo $is_en ? '← Back' : '← უკან'; ?></button>
  <div class="drawer-view-scroll" id="public-person-content" aria-live="polite"></div>
</div>
<?php include __DIR__ . '/drawer/information.php'; ?>
<?php include __DIR__ . '/drawer/messages.php'; ?>
<?php include __DIR__ . '/drawer/map-pane.php'; ?>
