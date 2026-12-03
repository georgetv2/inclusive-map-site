<?php if ($active_tab === 'outings'): ?>
<div class="card manager-outings" style="width:100%;max-width:1200px;margin:0 auto">
  <h2 class="card-title">გასვლის გეგმები</h2>
  <p class="easy-help">შექმენი მზა გეგმები, დაამატე გაჩერებები და გამოაქვეყნე. პირადი გეგმების რედაქტირებისას გაზიარებული ბმულიც განახლდება.</p>
  <?php $outing_admin = true; include dirname(__DIR__,2) . '/views/public/outing-planner.php'; ?>
</div>
<link rel="stylesheet" href="../assets/css/outing-planner.css?v=<?= filemtime(dirname(__DIR__,2).'/assets/css/outing-planner.css') ?>">
<script src="../assets/js/outing-planner.js?v=<?= filemtime(dirname(__DIR__,2).'/assets/js/outing-planner.js') ?>" data-workspace="/assets/js/outing-workspace.js?v=<?= filemtime(dirname(__DIR__,2).'/assets/js/outing-workspace.js') ?>" defer></script>
<?php endif; ?>
