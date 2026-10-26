<?php $backFallback = $is_en ? '/en' : '/'; ?>
<a href="<?= $backFallback ?>" class="site-page-back" data-site-page-back
   style="display:inline-flex;align-items:center;gap:8px;margin:15px 0 10px;padding:8px 13px;border:1px solid #d8e4ea;border-radius:999px;background:#fff;color:#173a48;font-size:14px;font-weight:600;text-decoration:none">
  <span aria-hidden="true">←</span><span><?= $is_en ? 'Back' : 'უკან' ?></span>
</a>
<script>
document.querySelector('[data-site-page-back]').addEventListener('click', function (event) {
  if (document.referrer && history.length > 1 && new URL(document.referrer).origin === location.origin && new URL(document.referrer).href !== location.href) {
    event.preventDefault(); history.back();
  }
});
</script>
