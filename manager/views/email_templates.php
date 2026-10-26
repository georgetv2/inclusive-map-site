<?php if ($active_tab === 'email_templates'): ?>
            <div class="card">
                <h2 class="card-title">მეილის შაბლონები (Email Templates)</h2>
                <p style="color: var(--text-muted); margin-bottom: 20px; font-size: 0.95rem;">
                    აქ შეგიძლიათ დაარედაქტიროთ სისტემური შეტყობინებების შაბლონები, რომლებიც იგზავნება მომხმარებლების ელფოსტაზე.
                </p>

                <form method="POST">
                    <div class="form-group-full" style="margin-bottom: 16px;">
                        <label>აირჩიეთ შაბლონი</label>
                        <select id="template-selector" name="template_key" onchange="loadSelectedTemplate()">
                            <option value="welcome_email">რეგისტრაციის მისალმება (Welcome Email)</option>
                            <option value="offer_email">მოხალისის შემოთავაზება (Offer Notification)</option>
                            <option value="confirm_email">შემოთავაზების დადასტურება (Confirmation Notification)</option>
                            <option value="end_reminder">მეგზურობის დასრულების შეხსენება</option>
                            <option value="end_reminder_requester">დასრულება და შეფასება — შშმ პირი</option>
                        </select>
                    </div>

                    <div class="form-group-full" style="margin-bottom: 16px;">
                        <label>წერილის სათაური (Subject)</label>
                        <input type="text" name="subject" id="template-subject" required>
                    </div>

                    <div class="form-group-full" style="margin-bottom: 20px;">
                        <label>წერილის ტექსტი (HTML WYSIWYG Editor)</label>
                        <textarea name="body" id="template-body" class="wysiwyg-editor"></textarea>
                    </div>
                    
                    <div style="background: rgba(255,255,255,0.02); border: 1px dashed var(--border); padding: 12px 16px; border-radius: 12px; margin-bottom: 20px;">
                        <h4 style="font-size: 0.85rem; font-weight: 600; color: var(--text); margin-bottom: 6px;">ხელმისაწვდომი ცვლადები:</h4>
                        <div style="font-family: monospace; font-size: 0.8rem; color: var(--primary); display: flex; flex-wrap: wrap; gap: 8px;">
                            <span>{full_name}</span>
                            <span>{role}</span>
                            <span>{year}</span>
                            <span>{requester_name}</span>
                            <span>{volunteer_name}</span>
                            <span>{place_title}</span>
                            <span>{meeting_point}</span>
                            <span>{date_time}</span>
                            <span>{requester_phone}</span>
                        </div>
                    </div>

                    <button type="submit" name="save_email_template" class="btn btn-primary">შაბლონის შენახვა</button>
                </form>
            </div>

            <!-- Pass templates to Javascript for dynamic loading -->
            <script>
                const emailTemplates = <?= json_encode($templates, JSON_UNESCAPED_UNICODE) ?>;
                function loadSelectedTemplate() {
                    const selector = document.getElementById('template-selector');
                    const subjectInput = document.getElementById('template-subject');
                    const selectedKey = selector.value;
                    
                    if (emailTemplates[selectedKey]) {
                        subjectInput.value = emailTemplates[selectedKey].subject || '';
                        
                        if (typeof tinymce !== 'undefined' && tinymce.get('template-body')) {
                            tinymce.get('template-body').setContent(emailTemplates[selectedKey].body || '');
                        } else {
                            document.getElementById('template-body').value = emailTemplates[selectedKey].body || '';
                        }
                    }
                }
                document.addEventListener("DOMContentLoaded", function() {
                    setTimeout(loadSelectedTemplate, 600);
                });
            </script>
        <?php endif; ?>

        <!-- TAB: NEWSLETTER -->
        
