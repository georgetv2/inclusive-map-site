(() => {
  const bar = '<span class="imv-skeleton-block"></span>';
  const card = '<div class="imv-skeleton-card"><div class="imv-skeleton-photo"></div>' +
    '<div class="imv-skeleton-lines">' + bar.repeat(3) + '</div></div>';
  const mission = '<div class="imv-skeleton-mission">' + bar +
    '<div class="imv-skeleton-mission-fields">' + bar.repeat(3) + '</div></div>';
  const conversation = '<div class="imv-skeleton-conversation"><div class="imv-skeleton-avatar"></div>' +
    '<div class="imv-skeleton-lines">' + bar.repeat(2) + '</div></div>';
  const layouts = {
    places: '<div class="imv-skeleton-brands">' + '<span class="imv-skeleton-avatar"></span>'.repeat(5) + '</div>' +
      '<div class="imv-skeleton-heading">' + bar + '</div><div class="imv-skeleton-cards">' + card.repeat(3) + '</div>' +
      '<div class="imv-skeleton-heading">' + bar + '</div><div class="imv-skeleton-cards">' + card.repeat(3) + '</div>',
    saved: '<div class="imv-skeleton-cards">' + card.repeat(2) + '</div>',
    missions: mission.repeat(3),
    conversations: conversation.repeat(4),
    messages: '<div class="imv-skeleton-bubbles">' + bar.repeat(4) + '</div>',
    projects: '<div class="imv-skeleton-project-intro imv-skeleton-lines">' + bar.repeat(3) + '</div>' +
      '<div class="imv-skeleton-cards">' + card.repeat(4) + '</div>',
    project: '<div class="imv-skeleton-project-intro imv-skeleton-lines">' + bar.repeat(3) + '</div>' +
      '<div class="imv-skeleton-project-facts">' + bar.repeat(4) + '</div>' + mission.repeat(2),
  };

  window.imvLoadingSkeleton = (layout, label) => (
    '<div class="imv-skeleton imv-skeleton--' + layout + '" role="status">' +
      '<span class="imv-skeleton-status">' + label + '</span>' +
      '<div aria-hidden="true">' + layouts[layout] + '</div>' +
    '</div>'
  );
})();
