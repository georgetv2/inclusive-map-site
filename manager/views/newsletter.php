<?php if ($active_tab === 'newsletter'): ?>
            <div class="card">
                <h2 class="card-title">მასობრივი მეილების დაგზავნა (Send Newsletter)</h2>
                <p style="color: var(--text-muted); margin-bottom: 20px; font-size: 0.95rem;">
                    აქედან შეგიძლიათ გაუგზავნოთ შეტყობინება სისტემაში დარეგისტრირებულ ყველა მომხმარებელს ან გაფილტროთ როლის მიხედვით.
                </p>

                <form method="POST" onsubmit="return confirm('დარწმუნებული ხართ, რომ გსურთ დაგზავნის დაწყება?');">
                    <div class="form-group-full" style="margin-bottom: 16px;">
                        <label>მიმღებთა ჯგუფი (Recipients)</label>
                        <select name="recipient_role">
                            <option value="all">ყველა დარეგისტრირებული მომხმარებელი</option>
                            <option value="volunteer">მხოლოდ მოხალისეები</option>
                            <option value="requester">მხოლოდ შშმ პირები (მომხმარებლები)</option>
                        </select>
                    </div>

                    <div class="form-group-full" style="margin-bottom: 16px;">
                        <label>წერილის სათაური (Subject)</label>
                        <input type="text" name="newsletter_subject" required placeholder="მაგ. სიახლეები Inclusion Hub-ზე!">
                    </div>

                    <div class="form-group-full" style="margin-bottom: 20px;">
                        <label>წერილის ტექსტი (HTML WYSIWYG Editor)</label>
                        <textarea name="newsletter_body" class="wysiwyg-editor" placeholder="დაწერეთ ტექსტი აქ..."></textarea>
                    </div>
                    
                    <div style="background: rgba(255,255,255,0.02); border: 1px dashed var(--border); padding: 12px 16px; border-radius: 12px; margin-bottom: 20px;">
                        <h4 style="font-size: 0.85rem; font-weight: 600; color: var(--text); margin-bottom: 6px;">შეგიძლიათ გამოიყენოთ დინამიური ცვლადები:</h4>
                        <div style="font-family: monospace; font-size: 0.8rem; color: var(--primary); display: flex; flex-wrap: wrap; gap: 8px;">
                            <span>{full_name}</span>
                            <span>{role}</span>
                            <span>{year}</span>
                        </div>
                    </div>

                    <button type="submit" name="send_newsletter" class="btn btn-primary">დაგზავნის დაწყება</button>
                </form>
            </div>
        <?php endif; ?>

        <!-- TAB: CHATS ARCHIVE (Accordion Cards View with PDF Export & Search) -->
        