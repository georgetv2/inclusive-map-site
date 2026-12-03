(function () {
  'use strict';
  const config = window.siteConfig?.managed_ui || {};
  const original = new WeakMap();
  let scheduled = false;
  function apply(root) {
    const lang = document.documentElement.lang === 'en' ? 'en' : 'ge';
    const copy = config.copy?.[lang] || {};
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode(node) {
      return node.parentElement?.closest('script,style,textarea,input,code,pre,[contenteditable]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
    }});
    let node;
    while ((node = walker.nextNode())) {
      if (!original.has(node)) original.set(node, node.nodeValue);
      const value = original.get(node), key = value.trim();
      const replacement = Object.hasOwn(copy, key) ? copy[key] : value;
      if (node.nodeValue !== replacement) node.nodeValue = replacement;
    }
  }
  function start() {
    apply(document.body);
    const roots=new Set();
    const observer = new MutationObserver(records => {
      for(const record of records)for(const node of record.addedNodes){
        if(node.nodeType===Node.TEXT_NODE)roots.add(node.parentElement);
        else if(node instanceof Element&&!node.closest('.mapboxgl-map,.imv-animateui-icon'))roots.add(node);
      }
      if(!roots.size)return;
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => { observer.disconnect(); for(const root of roots)if(root?.isConnected)apply(root);roots.clear();observer.observe(document.body,{childList:true,subtree:true}); scheduled = false; });
    });
    observer.observe(document.body,{childList:true,subtree:true});
  }
  if (Object.keys(config.copy || {}).length) document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded',start) : start();
})();
