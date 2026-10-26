<?php if ($active_tab === 'agreement'): ?>
            <div class="card">
                <div class="card-header" style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <h2 class="card-title">📄 ხელშეკრულებისა და ინვოისის გენერატორი</h2>
                        <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 4px;">შექმენით ან ჩამოტვირთეთ ოფიციალური შეთანხმება და ინვოისი ნებისმიერი კომპანიისთვის</p>
                    </div>
                </div>

                <div style="padding: 24px;">
                    
                    <!-- Pre-fill from existing request selector -->
                    <?php if (!empty($place_requests)): ?>
                        <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 16px 20px; border-radius: 12px; margin-bottom: 24px;">
                            <label style="font-size: 0.88rem; font-weight: 700; color: #334155; display: block; margin-bottom: 8px;">
                                📥 აირჩიეთ არსებული განაცხადებიდან ავტომატური შევსებისთვის:
                            </label>
                            <select id="request-selector" class="form-control" onchange="prefillAgreementForm()" style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #cbd5e1; font-family: inherit;">
                                <option value="">-- აირჩიეთ განაცხადი --</option>
                                <?php foreach ($place_requests as $req): ?>
                                    <option value="<?= htmlspecialchars(json_encode($req, JSON_HEX_APOS | JSON_HEX_QUOT)) ?>">
                                        <?= htmlspecialchars($req['org_name']) ?> (ინვოისი #<?= htmlspecialchars($req['invoice_code']) ?>) - <?= count($req['addresses']) ?> ფილიალი - <?= $req['amount'] ?> GEL
                                    </option>
                                <?php endforeach; ?>
                            </select>
                        </div>
                    <?php endif; ?>

                    <?php
                    $preset_b2b_name = htmlspecialchars($_GET['b2b_name'] ?? '');
                    $preset_b2b_email = htmlspecialchars($_GET['b2b_email'] ?? '');
                    $preset_b2b_phone = htmlspecialchars($_GET['b2b_phone'] ?? '');
                    ?>

                    <!-- Form for details -->
                    <form id="agreement-generator-form" action="../print_agreement.php" method="GET" target="_blank" style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                        
                        <div>
                            <label style="font-size: 0.85rem; font-weight: 700; color: #475569; display: block; margin-bottom: 6px;">კომპანიის დასახელება *</label>
                            <input type="text" id="arg_company_name" name="company_name" value="<?= $preset_b2b_name ?>" class="form-control" placeholder="მაგ. ალტა" required style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #cbd5e1;">
                        </div>

                        <div>
                            <label style="font-size: 0.85rem; font-weight: 700; color: #475569; display: block; margin-bottom: 6px;">ორგანიზაციული ფორმა</label>
                            <select id="arg_company_type" name="company_type" class="form-control" style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #cbd5e1;">
                                <option value="შპს">შპს (შეზღუდული პასუხისმგებლობის საზოგადოება)</option>
                                <option value="სს">სს (სააქციო საზოგადოება)</option>
                                <option value="ააიპ">ააიპ (არასამეწარმეო იურიდიული პირი)</option>
                                <option value="ინდ. მეწარმე">ინდ. მეწარმე</option>
                            </select>
                        </div>

                        <div>
                            <label style="font-size: 0.85rem; font-weight: 700; color: #475569; display: block; margin-bottom: 6px;">საიდენტიფიკაციო კოდი (ს/კ) *</label>
                            <input type="text" id="arg_company_id" name="company_id" class="form-control" placeholder="მაგ. 204123456" required style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #cbd5e1;">
                        </div>

                        <div>
                            <label style="font-size: 0.85rem; font-weight: 700; color: #475569; display: block; margin-bottom: 6px;">დირექტორის სახელი და გვარი *</label>
                            <input type="text" id="arg_director_name" name="director_name" class="form-control" placeholder="მაგ. გიორგი გიორგაძე" required style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #cbd5e1;">
                        </div>

                        <div>
                            <label style="font-size: 0.85rem; font-weight: 700; color: #475569; display: block; margin-bottom: 6px;">იურიდიული / ფაქტობრივი მისამართი</label>
                            <input type="text" id="arg_address" name="address" class="form-control" placeholder="მაგ. ქ. თბილისი, ჭავჭავაძის გამზ. 12" style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #cbd5e1;">
                        </div>

                        <div>
                            <label style="font-size: 0.85rem; font-weight: 700; color: #475569; display: block; margin-bottom: 6px;">საკონტაქტო ელ-ფოსტა</label>
                            <input type="email" id="arg_email" name="email" value="<?= $preset_b2b_email ?>" class="form-control" placeholder="info@company.ge" style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #cbd5e1;">
                        </div>

                        <div>
                            <label style="font-size: 0.85rem; font-weight: 700; color: #475569; display: block; margin-bottom: 6px;">ტელეფონი</label>
                            <input type="text" id="arg_phone" name="phone" value="<?= $preset_b2b_phone ?>" class="form-control" placeholder="+995 599 00 00 00" style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #cbd5e1;">
                        </div>

                        <div>
                            <label style="font-size: 0.85rem; font-weight: 700; color: #475569; display: block; margin-bottom: 6px;">ინვოისის / შეთანხმების #</label>
                            <input type="text" id="arg_code" name="code" class="form-control" value="IHM68<?= rand(1000, 9999) ?>" style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #cbd5e1; font-family: monospace; font-weight: bold;">
                        </div>

                        <div>
                            <label style="font-size: 0.85rem; font-weight: 700; color: #475569; display: block; margin-bottom: 6px;">წლიური შენატანი (GEL)</label>
                            <input type="number" id="arg_amount" name="amount" class="form-control" value="<?= htmlspecialchars((string)($site_config['business']['annual_fee'] ?? 35)) ?>" style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #cbd5e1; font-weight: bold;">
                        </div>

                        <div>
                            <label style="font-size: 0.85rem; font-weight: 700; color: #475569; display: block; margin-bottom: 6px;">შეთანხმების თარიღი</label>
                            <input type="text" id="arg_date_str" name="date_str" class="form-control" value="„<?= date('j') ?>“ <?= $monthsGE[(int)date('n')] ?> <?= date('Y') ?> წ." style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #cbd5e1;">
                        </div>

                        <div>
                            <label style="font-size: 0.85rem; font-weight: 700; color: #475569; display: block; margin-bottom: 6px;">მიმღები ბანკი (არასავალდებულო)</label>
                            <input type="text" id="arg_bank_name" name="bank_name" class="form-control" placeholder="მაგ. ს.ს. თიბისი ბანკი" style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #cbd5e1;">
                        </div>

                        <div>
                            <label style="font-size: 0.85rem; font-weight: 700; color: #475569; display: block; margin-bottom: 6px;">IBAN / საბანკო ანგარიში (არასავალდებულო)</label>
                            <input type="text" id="arg_iban" name="iban" class="form-control" placeholder="მაგ. GE67TB7947436080100018" style="width: 100%; padding: 10px; border-radius: 8px; border: 1px solid #cbd5e1; font-family: monospace;">
                        </div>

                        <!-- Submit Action Buttons -->
                        <div style="grid-column: span 2; display: flex; gap: 12px; margin-top: 15px; border-top: 1px solid #e2e8f0; padding-top: 20px; flex-wrap: wrap;">
                            <button type="button" onclick="saveAndSubmitAgreement('save')" class="btn btn-primary" style="background: #10b981; color: white; padding: 12px 24px; font-weight: 700; font-size: 0.95rem; display: inline-flex; align-items: center; gap: 8px; border: none; cursor: pointer; border-radius: 8px;">
                                💾 შენახვა & ფასიან განაცხადებში დამატება
                            </button>
                            <button type="button" onclick="saveAndSubmitAgreement('agreement')" class="btn btn-primary" style="background: #059669; color: white; padding: 12px 24px; font-weight: 700; font-size: 0.95rem; display: inline-flex; align-items: center; gap: 8px; border: none; cursor: pointer; border-radius: 8px;">
                                📄 ხელშეკრულების ნახვა / ბეჭდვა (PDF)
                            </button>
                            <button type="button" onclick="saveAndSubmitAgreement('invoice')" class="btn btn-secondary" style="background: #2563eb; color: white; padding: 12px 24px; font-weight: 700; font-size: 0.95rem; display: inline-flex; align-items: center; gap: 8px; border: none; cursor: pointer; border-radius: 8px;">
                                🧾 შესაბამისი ინვოისის ნახვა / ბეჭდვა
                            </button>
                        </div>

                    </form>
                </div>
            </div>

            
        <?php endif; ?>

        <!-- TAB: CATEGORIES -->
        