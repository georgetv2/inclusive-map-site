document.addEventListener("DOMContentLoaded", function() {
            const menuToggle = document.getElementById('manager-menu-toggle');
            const sidebar = document.getElementById('manager-sidebar');
            if (menuToggle && sidebar) {
                const setMenuOpen = (open) => {
                    sidebar.classList.toggle('is-open', open);
                    menuToggle.setAttribute('aria-expanded', String(open));
                };
                menuToggle.addEventListener('click', () => setMenuOpen(!sidebar.classList.contains('is-open')));
                document.addEventListener('keydown', (event) => {
                    if (event.key !== 'Escape' || !sidebar.classList.contains('is-open') || !menuToggle.offsetWidth) return;
                    setMenuOpen(false);
                    menuToggle.focus();
                });
                matchMedia('(max-width: 768px)').addEventListener('change', () => setMenuOpen(false));
            }

            document.querySelectorAll('.table-responsive:not([tabindex])').forEach(region => {
                region.tabIndex = 0;
                const title = region.closest('.card')?.querySelector('.card-title');
                if (title) {
                    region.setAttribute('role', 'region');
                    region.setAttribute('aria-label', title.textContent.trim());
                }
            });

            const restoreAvatar = (image) => {
                if (image.matches('.manager-user-avatar') && image.getAttribute('src') !== '/images/default-avatar.svg') {
                    image.src = '/images/default-avatar.svg';
                }
            };
            document.addEventListener('error', event => {
                if (event.target instanceof HTMLImageElement) restoreAvatar(event.target);
            }, true);
            document.querySelectorAll('.manager-user-avatar').forEach(image => {
                if (image.complete && !image.naturalWidth) restoreAvatar(image);
            });

            const placeForm = document.querySelector('#place-modal form');
            if (placeForm) placeForm.addEventListener('submit', async function(event) {
                const input = placeForm.querySelector('input[name="place_photo[]"]');
                if (!input || !input.files.length || placeForm.dataset.photoOptimized === '1') return;
                event.preventDefault();
                const submitter = event.submitter;
                if (submitter) submitter.disabled = true;
                try {
                    const transfer = new DataTransfer();
                    for (const file of input.files) transfer.items.add(await optimizePlacePhoto(file));
                    input.files = transfer.files;
                    placeForm.dataset.photoOptimized = '1';
                    if (submitter) submitter.disabled = false;
                    placeForm.requestSubmit(submitter || undefined);
                } catch (error) {
                    if (submitter) submitter.disabled = false;
                    alert(error.message || 'ფოტოს დამუშავება ვერ მოხერხდა.');
                }
            });
            if (typeof tinymce !== 'undefined') {
                tinymce.init({
                    selector: '.wysiwyg-editor',
                    height: 400,
                    plugins: 'advlist autolink lists link image charmap preview anchor searchreplace visualblocks code fullscreen insertdatetime media table code help wordcount',
                    toolbar: 'undo redo | blocks | bold italic backcolor | alignleft aligncenter alignright alignjustify | bullist numlist outdent indent | removeformat | image link code',
                    image_title: true,
                    automatic_uploads: true,
                    file_picker_types: 'image',
                    images_upload_url: '../upload_email_image.php',
                    setup: function (editor) {
                        editor.on('change', function () {
                            editor.save();
                        });
                    }
                });
            }
        });;

function copyB2BEmail(email, btnEl) {
                    navigator.clipboard.writeText(email).then(function() {
                        showCopyNotification(email, btnEl);
                    }).catch(function(err) {
                        var tempInput = document.createElement('input');
                        tempInput.value = email;
                        document.body.appendChild(tempInput);
                        tempInput.select();
                        document.execCommand('copy');
                        document.body.removeChild(tempInput);
                        showCopyNotification(email, btnEl);
                    });
                }

                function showCopyNotification(email, btnEl) {
                    if (typeof showAdminToast === 'function') {
                        showAdminToast('✓ მეილი კოპირებულია: ' + email, 'success');
                    }
                    if (btnEl) {
                        var origHtml = btnEl.innerHTML;
                        btnEl.innerHTML = '✓ კოპირებულია!';
                        btnEl.style.background = '#10b981';
                        btnEl.style.color = '#ffffff';
                        btnEl.style.borderColor = '#10b981';
                        setTimeout(function() {
                            btnEl.innerHTML = origHtml;
                            btnEl.style.background = '';
                            btnEl.style.color = '';
                            btnEl.style.borderColor = '';
                        }, 2000);
                    }
                };

function prefillAgreementForm() {
                    var select = document.getElementById('request-selector');
                    if (!select.value) return;
                    try {
                        var req = JSON.parse(select.value);
                        document.getElementById('arg_company_name').value = req.org_name || '';
                        document.getElementById('arg_director_name').value = req.contact_name || '';
                        document.getElementById('arg_email').value = req.contact_email || '';
                        document.getElementById('arg_phone').value = req.contact_phone || '';
                        document.getElementById('arg_code').value = req.invoice_code || '';
                        if (req.amount) document.getElementById('arg_amount').value = req.amount;
                        if (req.company_id) document.getElementById('arg_company_id').value = req.company_id;
                        if (req.company_type) document.getElementById('arg_company_type').value = req.company_type;
                        if (req.address) document.getElementById('arg_address').value = req.address;
                        if (req.bank_name) document.getElementById('arg_bank_name').value = req.bank_name;
                        if (req.iban) document.getElementById('arg_iban').value = req.iban;
                    } catch(e) { console.error(e); }
                }

                function saveAndSubmitAgreement(actionType) {
                    var form = document.getElementById('agreement-generator-form');
                    var companyName = document.getElementById('arg_company_name').value.trim();
                    if (!companyName) {
                        alert('გთხოვთ მიუთითოთ კომპანიის დასახელება!');
                        document.getElementById('arg_company_name').focus();
                        return;
                    }
                    
                    var formData = new FormData(form);
                    formData.append('save_manual_agreement', '1');
                    
                    fetch('index.php', {
                        method: 'POST',
                        body: formData
                    }).then(function(res) {
                        if (actionType === 'save') {
                            window.location.href = '?tab=place_requests';
                        } else if (actionType === 'agreement') {
                            var params = new URLSearchParams(new FormData(form)).toString();
                            window.open('../print_agreement.php?' + params, '_blank');
                        } else if (actionType === 'invoice') {
                            var code = document.getElementById('arg_code').value;
                            window.open('../print_invoice.php?code=' + encodeURIComponent(code), '_blank');
                        }
                    }).catch(function(err) {
                        console.error(err);
                        if (actionType === 'save') {
                            window.location.href = '?tab=place_requests';
                        }
                    });
                };

function toggleAdminChatCard(reqId) {
                    const body = document.getElementById('admin-chat-body-' + reqId);
                    const icon = document.getElementById('toggle-icon-' + reqId);
                    const text = document.getElementById('toggle-text-' + reqId);
                    if (!body) return;
                    if (body.style.display === 'none' || body.style.display === '') {
                        body.style.display = 'flex';
                        if (icon) icon.textContent = '▲';
                        if (text) text.textContent = 'აკეცვა';
                    } else {
                        body.style.display = 'none';
                        if (icon) icon.textContent = '▼';
                        if (text) text.textContent = 'მიმოწერის ნახვა';
                    }
                }

                function expandAllAdminChats() {
                    const bodies = document.querySelectorAll('[id^="admin-chat-body-"]');
                    bodies.forEach(b => {
                        b.style.display = 'flex';
                        const reqId = b.id.replace('admin-chat-body-', '');
                        const icon = document.getElementById('toggle-icon-' + reqId);
                        const text = document.getElementById('toggle-text-' + reqId);
                        if (icon) icon.textContent = '▲';
                        if (text) text.textContent = 'აკეცვა';
                    });
                }

                function collapseAllAdminChats() {
                    const bodies = document.querySelectorAll('[id^="admin-chat-body-"]');
                    bodies.forEach(b => {
                        b.style.display = 'none';
                        const reqId = b.id.replace('admin-chat-body-', '');
                        const icon = document.getElementById('toggle-icon-' + reqId);
                        const text = document.getElementById('toggle-text-' + reqId);
                        if (icon) icon.textContent = '▼';
                        if (text) text.textContent = 'მიმოწერის ნახვა';
                    });
                }

                function filterAdminChats() {
                    const query = (document.getElementById('admin-chat-search').value || '').toLowerCase().trim();
                    const cards = document.querySelectorAll('.admin-chat-card');
                    cards.forEach(card => {
                        const searchData = card.getAttribute('data-search') || '';
                        const cardText = card.textContent.toLowerCase();
                        if (!query || searchData.includes(query) || cardText.includes(query)) {
                            card.style.display = 'block';
                        } else {
                            card.style.display = 'none';
                        }
                    });
                };

function openPlaceModal(place = null) {
            const modal = document.getElementById('place-modal');
            const titleEl = document.getElementById('place-modal-title');
            
            // Fields
            const idInput = document.getElementById('form-place-id');
            const titleGE = document.getElementById('form-place-titleGE');
            const titleEN = document.getElementById('form-place-titleEN');
            const addressGE = document.getElementById('form-place-addressGE');
            const addressEN = document.getElementById('form-place-addressEN');
            const lat = document.getElementById('form-place-lat');
            const lng = document.getElementById('form-place-lng');
            const category = document.getElementById('form-place-category');
            const gmaps = document.getElementById('form-place-gmaps');
            const photoInput = modal.querySelector('input[name="place_photo[]"]');
            if (photoInput) photoInput.value = '';
            const photoCategory = modal.querySelector('select[name="place_photo_category"]');
            if (photoCategory) photoCategory.selectedIndex = 0;
            const placeForm = modal.querySelector('form');
            if (placeForm) delete placeForm.dataset.photoOptimized;
            
            const featRamp = document.getElementById('form-place-feat-ramp');
            const featWheelchair = document.getElementById('form-place-feat-wheelchair');
            const featToilet = document.getElementById('form-place-feat-toilet');
            const featParking = document.getElementById('form-place-feat-parking');
            const featBraille = document.getElementById('form-place-feat-braille');
            const verified = document.getElementById('form-place-verified');
            const detailKeys = ['summary', 'entrance', 'interior', 'restroom', 'parking'];
            const fillDetails = (details) => {
                detailKeys.forEach(key => {
                    ['GE', 'EN'].forEach(lang => {
                        document.getElementById(`form-place-detail-${key}-${lang.toLowerCase()}`).value = details[key + lang] || '';
                    });
                });
                document.getElementById('form-place-checked-at').value = details.checkedAt || '';
            };

            if (place) {
                titleEl.textContent = 'ობიექტის რედაქტირება';
                idInput.value = place.id;
                titleGE.value = place.titleGE || '';
                titleEN.value = place.titleEN || '';
                addressGE.value = place.addressGE || '';
                addressEN.value = place.addressEN || '';
                lat.value = place.lat || '';
                lng.value = place.lng || '';
                category.value = place.category || '';
                gmaps.value = place.googleMapsLink || '';
                
                // Features Checkboxes
                const feats = place.features || [];
                featWheelchair.checked = feats.includes('wheelchair');
                featRamp.checked = feats.includes('ramp');
                featToilet.checked = feats.includes('toilet');
                featParking.checked = feats.includes('parking');
                featBraille.checked = feats.includes('braille');
                document.getElementById('form-place-feat-seating').checked = feats.includes('seating');
                document.getElementById('form-place-feat-path').checked = feats.includes('path');
                verified.checked = !!place.verified;
                fillDetails(place.details || {});
            } else {
                titleEl.textContent = 'ახალი ობიექტის დამატება';
                idInput.value = '';
                titleGE.value = '';
                titleEN.value = '';
                addressGE.value = '';
                addressEN.value = '';
                lat.value = '';
                lng.value = '';
                category.selectedIndex = 0;
                gmaps.value = '';
                
                featRamp.checked = false;
                featWheelchair.checked = false;
                featToilet.checked = false;
                featParking.checked = false;
                featBraille.checked = false;
                document.getElementById('form-place-feat-seating').checked = false;
                document.getElementById('form-place-feat-path').checked = false;
                verified.checked = false;
                fillDetails({});
            }
            modal.classList.add('active');
        }

        function closePlaceModal() {
            document.getElementById('place-modal').classList.remove('active');
        }

        function openCatModal(cat = null) {
            const modal = document.getElementById('cat-modal');
            const titleEl = document.getElementById('cat-modal-title');
            
            const isEditInput = document.getElementById('form-cat-isedit');
            const idInput = document.getElementById('form-cat-id');
            const nameGE = document.getElementById('form-cat-nameGE');
            const nameEN = document.getElementById('form-cat-nameEN');
            const color = document.getElementById('form-cat-color');
            const emoji = document.getElementById('form-cat-emoji');

            if (cat) {
                titleEl.textContent = 'კატეგორიის რედაქტირება';
                isEditInput.value = '1';
                idInput.value = cat.id;
                idInput.readOnly = true; // category id is key, cannot be changed once created
                nameGE.value = cat.nameGE || '';
                nameEN.value = cat.nameEN || '';
                color.value = cat.color || '#6b7280';
                emoji.value = cat.emoji || '🏢';
            } else {
                titleEl.textContent = 'ახალი კატეგორია';
                isEditInput.value = '0';
                idInput.value = '';
                idInput.readOnly = false;
                nameGE.value = '';
                nameEN.value = '';
                color.value = '#6b7280';
                emoji.value = '🏢';
            }
            const visibleAccess = cat?.visibleAccess;
            modal.querySelectorAll('input[name="cat_access[]"]').forEach(input => {
                input.checked = !Array.isArray(visibleAccess) || visibleAccess.includes(input.value);
            });
            modal.classList.add('active');
        }

        function closeCatModal() {
            document.getElementById('cat-modal').classList.remove('active');
        }

        function createPlaceFromScan(scan) {
            const place = {
                id: '',
                titleGE: scan.user_comment || scan.ai_title || 'ახალი ობიექტი',
                titleEN: scan.ai_title_en || 'New Place',
                addressGE: scan.user_address || scan.ai_address || '',
                addressEN: scan.user_address || scan.ai_address_en || '',
                lat: scan.lat || 41.7151,
                lng: scan.lng || 44.7871,
                category: scan.ai_category || 'other',
                features: scan.ai_features || [],
                googleMapsLink: '',
                verified: true
            };
            openPlaceModal(place);
        }

        function openRequestModal(req) {
            const modal = document.getElementById('request-modal');
            document.getElementById('form-req-id').value = req.id || '';
            document.getElementById('form-req-place').value = req.place_title || '';
            document.getElementById('form-req-user').value = req.user_name || '';
            document.getElementById('form-req-user-phone').value = req.user_phone || '';
            document.getElementById('form-req-meeting').value = req.meeting_point || '';
            document.getElementById('form-req-datetime').value = req.date_time || '';
            const typeSelect = document.getElementById('form-req-type');
            typeSelect.querySelectorAll('[data-preserved]').forEach(option => option.remove());
            const type = req.assistance_type || 'wheelchair';
            if(!Array.from(typeSelect.options).some(option=>option.value===type)){const option=new Option(type,type);option.dataset.preserved='1';typeSelect.add(option);}
            typeSelect.value = type;
            document.getElementById('form-req-status').value = req.status || 'pending';
            
            document.getElementById('form-req-vol-id').value = req.volunteer_id || '';
            document.getElementById('form-req-vol-name').value = req.volunteer_name || '';
            document.getElementById('form-req-vol-phone').value = req.volunteer_phone || '';
            
            document.getElementById('form-req-vol-complete').checked = !!req.volunteer_confirmed_complete;
            document.getElementById('form-req-req-complete').checked = !!req.requester_confirmed_complete;
            
            modal.classList.add('active');
        }

        function closeRequestModal() {
            document.getElementById('request-modal').classList.remove('active');
        }

        function openUserModal(user) {
            const modal = document.getElementById('user-modal');
            document.getElementById('form-user-id').value = user.id || '';
            document.getElementById('form-user-fullname').value = user.full_name || '';
            document.getElementById('form-user-username').value = user.username || '';
            document.getElementById('form-user-phone').value = user.phone || '';
            document.getElementById('form-user-age').value = user.age || '';
            document.getElementById('form-user-role').value = user.role || 'requester';
            
            modal.classList.add('active');
        }

        function closeUserModal() {
            document.getElementById('user-modal').classList.remove('active');
        }

        // Chat Archive helper functions
        let activeChatRequest = null;

        function filterChatsTable() {
            const input = document.getElementById('chat-search');
            if (!input) return;
            const filter = input.value.toLowerCase();
            const rows = document.querySelectorAll('.chat-row');
            
            rows.forEach(row => {
                const text = row.textContent.toLowerCase();
                if (text.includes(filter)) {
                    row.style.display = '';
                } else {
                    row.style.display = 'none';
                }
            });
        }

        function openChatLog(requestId, placeTitle, requesterName, volunteerName, volunteerId, messagesJson) {
            const modal = document.getElementById('chat-log-modal');
            const titleEl = document.getElementById('chat-log-title');
            const bodyEl = document.getElementById('chat-log-body');
            if (!modal || !titleEl || !bodyEl) return;
            
            titleEl.textContent = `💬 ჩატის ისტორია - მოთხოვნა #${requestId} (${placeTitle})`;
            
            bodyEl.innerHTML = '';
            let messages = [];
            try {
                messages = typeof messagesJson === 'string' ? JSON.parse(messagesJson) : messagesJson;
            } catch (e) {
                console.error("Error parsing messages:", e);
            }

            // Save active request globally for exporting
            activeChatRequest = {
                requestId: requestId,
                placeTitle: placeTitle,
                requesterName: requesterName,
                volunteerName: volunteerName,
                volunteerId: volunteerId,
                messages: messages
            };
            
            if (!messages || messages.length === 0) {
                bodyEl.innerHTML = '<div style="color: #94a3b8; text-align: center; padding: 40px; font-family: var(--font-firago);">მიმოწერა არ მოიძებნა.</div>';
            } else {
                messages.forEach(msg => {
                    const isVolunteer = (msg.sender_id && volunteerId && msg.sender_id === volunteerId);
                    const senderName = msg.sender_name || (isVolunteer ? volunteerName : requesterName);
                    
                    let time = '';
                    if (msg.timestamp) {
                        try {
                            time = new Date(msg.timestamp).toLocaleString('ka-GE', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' });
                        } catch (err) {
                            time = msg.timestamp;
                        }
                    }
                    
                    const isSystem = msg.system === true;
                    if (isSystem) {
                        bodyEl.innerHTML += `
                            <div style="align-self: center; background: rgba(255,255,255,0.05); color: #94a3b8; font-size: 0.75rem; padding: 6px 12px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.08); font-family: var(--font-firago);">
                                ⚙️ ${msg.message} (${time})
                            </div>
                        `;
                        return;
                    }
                    
                    const align = isVolunteer ? 'flex-end' : 'flex-start';
                    const textBg = isVolunteer ? 'rgba(34, 197, 94, 0.15)' : 'rgba(37, 99, 235, 0.15)';
                    const borderCol = isVolunteer ? '#22c55e' : '#2563eb';
                    
                    let imgHtml = '';
                    if (msg.image_url) {
                        imgHtml = `<img src="../${msg.image_url}" alt="Attachment" style="max-width: 100%; border-radius: 10px; margin-top: 8px; border: 1px solid rgba(255,255,255,0.1); cursor: pointer;" onclick="window.open('../${msg.image_url}', '_blank')">`;
                    }
                    
                    bodyEl.innerHTML += `
                        <div style="align-self: ${align}; max-width: 80%; display: flex; flex-direction: column; gap: 4px; align-items: ${align === 'flex-end' ? 'flex-end' : 'flex-start'};">
                            <span style="font-size: 0.75rem; color: #94a3b8; font-weight: 600; font-family: var(--font-firago);">
                                ${senderName} (${isVolunteer ? 'მოხალისე' : 'შშმ პირი'})
                            </span>
                            <div style="background: ${textBg}; border: 1px solid ${borderCol}; padding: 10px 14px; border-radius: 14px; color: white; font-size: 0.88rem; line-height: 1.4; border-top-left-radius: ${align === 'flex-start' ? '2px' : '14px'}; border-top-right-radius: ${align === 'flex-end' ? '2px' : '14px'}; font-family: var(--font-firago);">
                                <div style="word-break: break-word;">${msg.message || ''}</div>
                                ${imgHtml}
                            </div>
                            <span style="font-size: 0.68rem; color: #64748b; font-family: var(--font-firago);">
                                ${time}
                            </span>
                        </div>
                    `;
                });
            }
            
            modal.classList.add('active');
        }

        function closeChatLogModal() {
            const modal = document.getElementById('chat-log-modal');
            if (modal) modal.classList.remove('active');
        }

        function exportChatLog() {
            if (!activeChatRequest) return;
            
            const { requestId, placeTitle, requesterName, volunteerName, volunteerId, messages } = activeChatRequest;
            
            const printWindow = window.open('', '_blank');
            if (!printWindow) {
                alert("გთხოვთ ჩართოთ Pop-up ფანჯრები ბრაუზერში ექსპორტის გამოსაყენებლად.");
                return;
            }
            
            let messagesHtml = '';
            messages.forEach(msg => {
                const isVolunteer = (msg.sender_id && volunteerId && msg.sender_id === volunteerId);
                const senderName = msg.sender_name || (isVolunteer ? volunteerName : requesterName);
                const role = isVolunteer ? 'მოხალისე' : 'შშმ პირი';
                
                let time = '';
                if (msg.timestamp) {
                    try {
                        time = new Date(msg.timestamp).toLocaleString('ka-GE');
                    } catch (err) {
                        time = msg.timestamp;
                    }
                }
                
                if (msg.system === true) {
                    messagesHtml += `
                        <div style="margin-bottom: 15px; padding: 10px; border-left: 3px solid #64748b; background: #f8fafc; font-style: italic; font-size: 0.85rem; font-family: Arial, sans-serif;">
                            <strong>[სისტემური შეტყობინება]:</strong> ${msg.message} <span style="color: #64748b; font-size: 0.75rem; float: right;">${time}</span>
                        </div>
                    `;
                } else {
                    messagesHtml += `
                        <div style="margin-bottom: 15px; padding: 10px; border-bottom: 1px solid #e2e8f0; font-family: Arial, sans-serif;">
                            <div style="margin-bottom: 5px;">
                                <strong style="color: ${isVolunteer ? '#16a34a' : '#1e3a8a'};">${senderName} (${role})</strong>
                                <span style="color: #64748b; font-size: 0.75rem; float: right;">${time}</span>
                            </div>
                            <div style="font-size: 0.9rem; line-height: 1.5; word-break: break-all;">
                                ${msg.message || ''}
                            </div>
                            ${msg.image_url ? `<div style="margin-top: 8px;"><img src="${window.location.origin}/${msg.image_url}" style="max-width: 250px; border-radius: 6px; border: 1px solid #cbd5e1;"></div>` : ''}
                        </div>
                    `;
                }
            });
            
            printWindow.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Inclusive Hub - ჩატის ამონაწერი #${requestId}</title>
                    <meta charset="utf-8">
                    
                </head>
                <body>
                    <div class="header">
                        <h1>INCLUSIVE HUB - ჩატის არქივი</h1>
                        <p>ოფიციალური ამონაწერი სერვერის მონაცემთა ბაზიდან</p>
                    </div>
                    
                    <table class="metadata-table">
                        <tr>
                            <th>მოთხოვნის ID</th>
                            <td>#${requestId}</td>
                        </tr>
                        <tr>
                            <th>ლოკაცია (ობიექტი)</th>
                            <td>${placeTitle}</td>
                        </tr>
                        <tr>
                            <th>შშმ პირი (მომთხოვნი)</th>
                            <td>${requesterName}</td>
                        </tr>
                        <tr>
                            <th>მოხალისე (მეგზური)</th>
                            <td>${volunteerName}</td>
                        </tr>
                        <tr>
                            <th>ექსპორტის თარიღი</th>
                            <td>${new Date().toLocaleString('ka-GE')}</td>
                        </tr>
                    </table>
                    
                    <div class="chat-section">
                        <h3>მიმოწერის ისტორია</h3>
                        ${messagesHtml}
                    </div>
                    
                    <script>
                        window.onload = function() {
                            setTimeout(function() {
                                window.print();
                            }, 500);
                        };
                    <\/script>
                
</body>
                </html>
            `);
            printWindow.document.close();
        }

        function showRequestDetails(req) {
            const modal = document.getElementById('paid-request-modal');
            const titleEl = document.getElementById('paid-request-modal-title');
            const bodyEl = document.getElementById('paid-request-modal-body');
            if (!modal || !titleEl || !bodyEl) return;
            
            const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
            titleEl.innerHTML = `📍 ფილიალები - <strong>${escape(req.org_name)}</strong> (${escape(req.invoice_code)})`;
            
            let html = '';
            req.addresses.forEach((addr, idx) => {
                let featuresHtml = '';
                addr.features.forEach(f => {
                    featuresHtml += `<span class="feature-tag">${f === 'ramp' ? '♿ პანდუსი' : (f === 'toilet' ? '🚻 საპირფარეშო' : (f === 'parking' ? '🚗 პარკინგი' : '🔠 ბრაილი/ბილიკი'))}</span>`;
                });
                if (!featuresHtml) featuresHtml = '<span style="color: #64748b; font-size: 0.75rem;">არცერთი მონიშნული</span>';
                
                html += `
                    <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 14px; padding: 16px; margin-bottom: 12px; text-align: left;">
                        <div style="font-weight: 700; color: #3b82f6; font-size: 0.95rem; margin-bottom: 6px;">📍 ფილიალი #${idx + 1}</div>
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 0.85rem; margin-bottom: 8px;">
                            <div>
                                <span style="color: #64748b;">სახელი (GE):</span> <strong>${escape(addr.titleGE)}</strong>
                            </div>
                            <div>
                                <span style="color: #64748b;">სახელი (EN):</span> <strong>${escape(addr.titleEN)}</strong>
                            </div>
                            <div>
                                <span style="color: #64748b;">მისამართი (GE):</span> <strong>${escape(addr.addressGE)}</strong>
                            </div>
                            <div>
                                <span style="color: #64748b;">მისამართი (EN):</span> <strong>${escape(addr.addressEN)}</strong>
                            </div>
                            <div>
                                <span style="color: #64748b;">კატეგორია:</span> <strong>${addr.category === 'other' ? 'სხვა (Other)' : escape(addr.category)}</strong>
                            </div>
                            <div>
                                <span style="color: #64748b;">კოორდინატები:</span> <strong style="font-family: monospace;">${escape(addr.lat)}, ${escape(addr.lng)}</strong>
                            </div>
                        </div>
                        <div style="margin-top: 8px;">
                            <span style="color: #64748b; font-size: 0.8rem; display: block; margin-bottom: 4px;">ადაპტაცია:</span>
                            ${featuresHtml}
                        </div>
                    </div>
                `;
            });
            
            bodyEl.innerHTML = html;
            modal.classList.add('active');
        }

        function closeRequestDetailsModal() {
            const modal = document.getElementById('paid-request-modal');
            if (modal) modal.classList.remove('active');
        };

document.addEventListener('click', event => {
    const button = event.target.closest('[data-request-branches]');
    if (button) showRequestDetails(JSON.parse(button.dataset.requestBranches));
});
