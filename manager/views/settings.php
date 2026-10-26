<?php if ($active_tab === 'settings'): ?>
            <div class="card">
                <div class="card-header">
                    <h2 class="card-title">საიტის ტექსტების რედაქტირება</h2>
                </div>

                <form method="POST">
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 30px;">
                        <!-- Georgian Content -->
                        <div>
                            <h3 style="font-size:1.05rem; font-weight:600; border-bottom:1px solid var(--border); padding-bottom:8px; margin-bottom:16px; color: var(--primary);">ქართული ვერსია (GE)</h3>
                            <div class="form-group-full" style="margin-bottom:16px;">
                                <label>საიტის სათაური</label>
                                <input type="text" name="headerTitle_ge" value="<?= htmlspecialchars($site_config['ge']['headerTitle'] ?? 'ინკლუზიური რუკა') ?>" required>
                            </div>
                            <div class="form-group-full" style="margin-bottom:16px;">
                                <label>ქვესათაური (ჰედერი)</label>
                                <input type="text" name="headerSubtitle_ge" value="<?= htmlspecialchars($site_config['ge']['headerSubtitle'] ?? 'ადაპტირებული ადგილების კატალოგი') ?>" required>
                            </div>
                            <div class="form-group-full" style="margin-bottom:16px;">
                                <label>სიდბარის სათაური</label>
                                <input type="text" name="catalogSubtitle_ge" value="<?= htmlspecialchars($site_config['ge']['catalogSubtitle'] ?? 'შშმ ადაპტირებული ადგილების კატალოგი') ?>" required>
                            </div>
                            <div class="form-group-full" style="margin-bottom:16px;">
                                <label>Accordion title (GE)</label>
                                <input type="text" name="accordionTitle_ge" value="<?= htmlspecialchars($site_config['ge']['accordionTitle'] ?? '') ?>" required>
                            </div>
                            <div class="form-group-full" style="margin-bottom:16px;">
                                <label>Site description (GE)</label>
                                <textarea name="siteDescription_ge" rows="7" required><?= htmlspecialchars($site_config['ge']['siteDescription'] ?? '') ?></textarea>
                            </div>
                            <div class="form-group-full" style="margin-bottom:16px;">
                                <label>საიტის პასუხისმგებლობის უარყოფა (Disclaimer)</label>
                                <textarea name="disclaimer_ge" rows="4" required><?= htmlspecialchars($site_config['ge']['disclaimer'] ?? '') ?></textarea>
                            </div>
                        </div>

                        <!-- English Content -->
                        <div>
                            <h3 style="font-size:1.05rem; font-weight:600; border-bottom:1px solid var(--border); padding-bottom:8px; margin-bottom:16px; color: var(--primary);">ინგლისური ვერსია (EN)</h3>
                            <div class="form-group-full" style="margin-bottom:16px;">
                                <label>Website Title</label>
                                <input type="text" name="headerTitle_en" value="<?= htmlspecialchars($site_config['en']['headerTitle'] ?? 'Inclusive Maps') ?>" required>
                            </div>
                            <div class="form-group-full" style="margin-bottom:16px;">
                                <label>Header Subtitle</label>
                                <input type="text" name="headerSubtitle_en" value="<?= htmlspecialchars($site_config['en']['headerSubtitle'] ?? 'Directory of Accessible Places') ?>" required>
                            </div>
                            <div class="form-group-full" style="margin-bottom:16px;">
                                <label>Sidebar Subtitle</label>
                                <input type="text" name="catalogSubtitle_en" value="<?= htmlspecialchars($site_config['en']['catalogSubtitle'] ?? 'Directory of PWD Accessible Places') ?>" required>
                            </div>
                            <div class="form-group-full" style="margin-bottom:16px;">
                                <label>Accordion title (EN)</label>
                                <input type="text" name="accordionTitle_en" value="<?= htmlspecialchars($site_config['en']['accordionTitle'] ?? '') ?>" required>
                            </div>
                            <div class="form-group-full" style="margin-bottom:16px;">
                                <label>Site description (EN)</label>
                                <textarea name="siteDescription_en" rows="7" required><?= htmlspecialchars($site_config['en']['siteDescription'] ?? '') ?></textarea>
                            </div>
                            <div class="form-group-full" style="margin-bottom:16px;">
                                <label>Website Disclaimer</label>
                                <textarea name="disclaimer_en" rows="4" required><?= htmlspecialchars($site_config['en']['disclaimer'] ?? '') ?></textarea>
                            </div>
                        </div>
                    </div>

                    <div style="margin-top:30px;border-top:1px solid var(--border);padding-top:24px;"><h3>Contact information</h3><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;"><div class="form-group-full"><label>Email</label><input type="email" name="contact_email" value="<?= htmlspecialchars($site_config['contact']['email'] ?? '') ?>" required></div><div class="form-group-full"><label>Phone (display)</label><input name="contact_phone_display" value="<?= htmlspecialchars($site_config['contact']['phone_display'] ?? '') ?>" required></div><div class="form-group-full"><label>Phone (tel link)</label><input name="contact_phone_href" value="<?= htmlspecialchars($site_config['contact']['phone_href'] ?? '') ?>" required></div><div class="form-group-full"><label>Website URL</label><input type="url" name="contact_website" value="<?= htmlspecialchars($site_config['contact']['website'] ?? '') ?>" required></div><div class="form-group-full"><label>Address (GE)</label><input name="contact_address_ge" value="<?= htmlspecialchars($site_config['contact']['address_ge'] ?? '') ?>" required></div><div class="form-group-full"><label>Address (EN)</label><input name="contact_address_en" value="<?= htmlspecialchars($site_config['contact']['address_en'] ?? '') ?>" required></div></div></div>
                    <div style="margin-top: 30px; border-top: 1px solid var(--border); padding-top: 20px; text-align: right;">
                        <button type="submit" name="save_settings" class="btn btn-primary">პარამეტრების შენახვა</button>
                    </div>
                </form>
            </div>
        <?php endif; ?>

        <!-- TAB: SCANS -->
        
