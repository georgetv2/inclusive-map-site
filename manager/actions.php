<?php
// POST Action Processor
$message = '';
$msg_type = 'success';
require __DIR__ . '/controls.php';
require __DIR__ . '/entity-actions.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (isset($_POST['update_barrier_id'])) {
        require_once dirname(__DIR__) . '/app/Support/BarrierReports.php';
        $barrierId = (string) $_POST['update_barrier_id'];
        $barrierStatus = (string) ($_POST['barrier_status'] ?? '');
        $barrierNote = mb_substr(trim((string) ($_POST['barrier_note'] ?? '')), 0, 1000);
        if (preg_match('/^[a-f0-9]{32}$/', $barrierId) && in_array($barrierStatus, barrier_report_statuses(), true)) {
            try {
                $statement = barrier_reports_db()->prepare('UPDATE barrier_reports SET status = ?, moderator_note = ? WHERE id = ?');
                $statement->execute([$barrierStatus, $barrierNote, $barrierId]);
                $message = $statement->rowCount() ? 'ბარიერის სტატუსი განახლდა.' : 'შეტყობინება ვერ მოიძებნა.';
                if (!$statement->rowCount()) $msg_type = 'error';
            } catch (Throwable $error) {
                error_log('Barrier review: ' . $error->getMessage());
                $message = 'ბარიერის სტატუსი ვერ განახლდა.';
                $msg_type = 'error';
            }
        } else {
            $message = 'არასწორი ბარიერის სტატუსი.';
            $msg_type = 'error';
        }
    }
    if (isset($_POST['save_manual_agreement']) || isset($_POST['toggle_b2b_offer_sent_id']) || isset($_POST['import_b2b_csv_action'])) {
        http_response_code(404);
        exit;
    }
    // 1. ADD / EDIT PLACE
    if (isset($_POST['save_place'])) {
        $id = isset($_POST['id']) && $_POST['id'] !== '' ? intval($_POST['id']) : null;
        $titleGE = $_POST['titleGE'] ?? '';
        $titleEN = $_POST['titleEN'] ?? '';
        $addressGE = $_POST['addressGE'] ?? '';
        $addressEN = $_POST['addressEN'] ?? '';
        $lat = floatval($_POST['lat'] ?? 0);
        $lng = floatval($_POST['lng'] ?? 0);
        $category = $_POST['category'] ?? '';
        $googleMapsLink = maps_security_google_maps_link($_POST['googleMapsLink'] ?? '');
        if ($googleMapsLink === null) {
            $message = 'მიუთითეთ Google Maps-ის მოქმედი ბმული.';
            $msg_type = 'error';
            return;
        }
        
        $features = [];
        if (isset($_POST['feat_wheelchair'])) $features[] = 'wheelchair';
        if (isset($_POST['feat_ramp'])) $features[] = 'ramp';
        if (isset($_POST['feat_toilet'])) $features[] = 'toilet';
        if (isset($_POST['feat_parking'])) $features[] = 'parking';
        if (isset($_POST['feat_braille'])) $features[] = 'braille';
        if (isset($_POST['feat_seating'])) $features[] = 'seating';
        if (isset($_POST['feat_path'])) $features[] = 'path';
        
        $verified = isset($_POST['verified']) ? true : false;
        $details = [];
        foreach (['summary', 'entrance', 'interior', 'restroom', 'parking'] as $detailKey) {
            foreach (['GE', 'EN'] as $language) {
                $details[$detailKey . $language] = mb_substr(trim((string) ($_POST['detail_' . $detailKey . '_' . $language] ?? '')), 0, 1000);
            }
        }
        $checkedAt = (string) ($_POST['detail_checked_at'] ?? '');
        $details['checkedAt'] = preg_match('/^\d{4}-\d{2}-\d{2}$/', $checkedAt) ? $checkedAt : '';
        
        if ($id) {
            // Edit existing
            foreach ($places as &$p) {
                if ($p['id'] === $id) {
                    $p['titleGE'] = $titleGE;
                    $p['titleEN'] = $titleEN;
                    $p['addressGE'] = $addressGE;
                    $p['addressEN'] = $addressEN;
                    $p['lat'] = $lat;
                    $p['lng'] = $lng;
                    $p['category'] = $category;
                    $p['googleMapsLink'] = $googleMapsLink;
                    $p['features'] = array_values(array_unique(array_merge(array_diff((array)($p['features'] ?? []), ['wheelchair','ramp','toilet','parking','braille','seating','path']), $features)));
                    $p['verified'] = $verified;
                    $p['details'] = $details;
                    break;
                }
            }
            $message = 'ობიექტი წარმატებით განახლდა!';
        } else {
            // Add new
            $next_id = 1;
            foreach ($places as $p) {
                if ($p['id'] >= $next_id) {
                    $next_id = $p['id'] + 1;
                }
            }
            $new_place = [
                'id' => $next_id,
                'titleGE' => $titleGE,
                'titleEN' => $titleEN,
                'addressGE' => $addressGE,
                'addressEN' => $addressEN,
                'lat' => $lat,
                'lng' => $lng,
                'category' => $category,
                'googleMapsLink' => $googleMapsLink,
                'features' => $features,
                'verified' => $verified,
                'details' => $details
            ];
            $places[] = $new_place;
            $message = 'ახალი ობიექტი წარმატებით დაემატა!';
        }
        save_json(DB_PATH, $places);
        $uploads = $_FILES['place_photo'] ?? null;
        if ($uploads && is_array($uploads['name'] ?? null)) {
            $batch=[]; foreach($uploads['name'] as $key=>$name) $batch[]=['name'=>$name,'tmp_name'=>$uploads['tmp_name'][$key]??'','type'=>$uploads['type'][$key]??'','size'=>$uploads['size'][$key]??0,'error'=>$uploads['error'][$key]??UPLOAD_ERR_NO_FILE];
        } else $batch=$uploads?[$uploads]:[];
        $uploaded=0; foreach($batch as $upload) {
            if (($upload['error']??UPLOAD_ERR_NO_FILE)===UPLOAD_ERR_NO_FILE) continue;
            try { place_photo_save_upload($upload,(int)($id?:$next_id),(string)($_POST['place_photo_category']??''),'admin',true); $uploaded++; }
            catch(Throwable $error) {
                error_log('Manager photo upload: ' . $error->getMessage());
                $message .= $error instanceof InvalidArgumentException ? ' ' . $error->getMessage() : ' ფოტო ვერ დაემატა.';
                $msg_type='error';
            }
        }
        if ($uploaded) $message.=' დაემატა '.$uploaded.' ფოტო.';
    }

    if (isset($_POST['place_photo_action'], $_POST['place_photo_id'])) {
        $photoAction = (string) $_POST['place_photo_action'];
        $photoId = (string) $_POST['place_photo_id'];
        if (in_array($photoAction, ['approve', 'reject', 'delete'], true) && preg_match('/^[a-f0-9]{32}$/', $photoId)) {
            try {
                $publishedR2Files = [];
                $publishedPrivateR2Files = [];
                place_photo_update(function (&$records) use ($photoAction, $photoId, &$publishedR2Files, &$publishedPrivateR2Files): void {
                    foreach ($records as $index => &$record) {
                        if (!is_array($record) || ($record['id'] ?? '') !== $photoId) continue;
                        $status = (string) ($record['status'] ?? '');
                        $extension = (string) ($record['extension'] ?? '');
                        if (!in_array($extension, ['webp', 'jpg'], true)) throw new RuntimeException('Invalid photo format.');
                        if ($photoAction === 'approve' && $status === 'pending') {
                            if (place_photo_r2_config()) {
                                $privateR2 = ($record['pending_storage'] ?? '') === 'r2-private';
                                place_photo_publish_to_r2($record, place_photo_pending_dir());
                                $record['status'] = 'approved';
                                foreach (['full', 'thumb'] as $variant) {
                                    if ($privateR2) $publishedPrivateR2Files[] = 'pending/place-photos/' . $photoId . '-' . $variant . '.' . $extension;
                                    else $publishedR2Files[] = place_photo_pending_dir() . '/' . $photoId . '-' . $variant . '.' . $extension;
                                }
                                return;
                            }
                            if (!is_dir(place_photo_public_dir()) && !@mkdir(place_photo_public_dir(), 0755, true)) throw new RuntimeException('Photo directory is unavailable.');
                            $moved = [];
                            try {
                                foreach (['full', 'thumb'] as $variant) {
                                    $name = $photoId . '-' . $variant . '.' . $extension;
                                    if (!@rename(place_photo_pending_dir() . '/' . $name, place_photo_public_dir() . '/' . $name)) throw new RuntimeException('Photo could not be published.');
                                    $moved[] = $name;
                                }
                            } catch (Throwable $error) {
                                foreach ($moved as $name) @rename(place_photo_public_dir() . '/' . $name, place_photo_pending_dir() . '/' . $name);
                                throw $error;
                            }
                            $record['status'] = 'approved';
                            return;
                        }
                        if (($photoAction === 'reject' && $status === 'pending') || ($photoAction === 'delete' && $status === 'approved')) {
                            if (($record['pending_storage'] ?? '') === 'r2-private') foreach (['full', 'thumb'] as $variant) imv_image_storage_request('DELETE', 'pending/place-photos/' . $photoId . '-' . $variant . '.' . $extension, '', true);
                            if (($record['storage'] ?? '') === 'r2') {
                                foreach (['full', 'thumb'] as $variant) place_photo_r2_request('DELETE', $photoId . '-' . $variant . '.' . $extension);
                            }
                            $directory = $status === 'pending' ? place_photo_pending_dir() : place_photo_public_dir();
                            foreach (['full', 'thumb'] as $variant) @unlink($directory . '/' . $photoId . '-' . $variant . '.' . $extension);
                            unset($records[$index]);
                            $records = array_values($records);
                            return;
                        }
                        throw new RuntimeException('This photo action is unavailable.');
                    }
                    throw new RuntimeException('Photo not found.');
                });
                foreach ($publishedR2Files as $file) @unlink($file);
                foreach ($publishedPrivateR2Files as $key) {
                    try { imv_image_storage_request('DELETE', $key, '', true); }
                    catch (Throwable $error) { error_log('Pending image cleanup: ' . $error->getMessage()); }
                }
                $message = 'ფოტოს მოქმედება შესრულდა.';
            } catch (Throwable $error) {
                error_log('Manager photo action: ' . $error->getMessage());
                $message = 'ფოტოს მოქმედება ვერ შესრულდა.';
                $msg_type = 'error';
            }
        }
    }
    
    // 2. TOGGLE VERIFICATION BADGE DIRECTLY
    if (isset($_POST['toggle_verified_id'])) {
        $toggle_id = intval($_POST['toggle_verified_id']);
        foreach ($places as &$p) {
            if ($p['id'] === $toggle_id) {
                $p['verified'] = !($p['verified'] ?? false);
                $message = 'ვერიფიკაციის სტატუსი განახლდა!';
                break;
            }
        }
        save_json(DB_PATH, $places);
    }
    
    // 3. DELETE PLACE
    if (isset($_POST['delete_place_id'])) {
        $del_id = intval($_POST['delete_place_id']);
        $places = array_values(array_filter($places, function($p) use ($del_id) {
            return $p['id'] !== $del_id;
        }));
        save_json(DB_PATH, $places);
        $message = 'ობიექტი წარმატებით წაიშალა!';
    }
    
    // 4. SAVE CATEGORIES
    if (isset($_POST['save_category'])) {
        $catId = (string) ($_POST['cat_id'] ?? '');
        $isEdit = ($_POST['is_edit_cat'] ?? '') === '1';
        $updates = [
            'id' => $catId,
            'nameGE' => $_POST['cat_nameGE'] ?? '',
            'nameEN' => $_POST['cat_nameEN'] ?? '',
            'color' => $_POST['cat_color'] ?? '#6b7280',
            'emoji' => $_POST['cat_emoji'] ?? '🏢',
        ];
        try {
            if (isset($_POST['cat_access_submitted'])) {
                $selection = $_POST['cat_access'] ?? [];
                if (!is_array($selection)) throw new InvalidArgumentException('ადაპტაციების არჩევანი არასწორია.');
                $updates['visibleAccess'] = MapsVenueAccessVisibility::selection($selection);
            }
            MapsStore::edit(CATS_PATH, static function (array &$rows) use ($catId, $isEdit, $updates): void {
                foreach ($rows as $index => $row) {
                    if ($row['id'] !== $catId) continue;
                    if (!$isEdit) throw new InvalidArgumentException('კატეგორია ამ ID-ით უკვე არსებობს.');
                    $rows[$index] = array_replace($row, $updates);
                    return;
                }
                if ($isEdit) throw new InvalidArgumentException('კატეგორია ვერ მოიძებნა.');
                $rows[] = $updates;
            });
            $categories = MapsStore::read(CATS_PATH);
            $message = $isEdit ? 'კატეგორია წარმატებით განახლდა!' : 'ახალი კატეგორია დაემატა!';
        } catch (InvalidArgumentException $error) {
            $message = $error->getMessage();
            $msg_type = 'error';
        } catch (Throwable $error) {
            error_log('Category save: ' . $error->getMessage());
            $message = 'კატეგორია ვერ შეინახა. სცადეთ ხელახლა.';
            $msg_type = 'error';
        }
    }

    // 5. DELETE CATEGORY
    if (isset($_POST['delete_cat_id'])) {
        $del_cat = $_POST['delete_cat_id'];
        $categories = array_values(array_filter($categories, function($c) use ($del_cat) {
            return $c['id'] !== $del_cat;
        }));
        save_json(CATS_PATH, $categories);
        $message = 'კატეგორია წარმატებით წაიშალა!';
    }
    
    // 6. SAVE SITE SETTINGS
    if (isset($_POST['save_settings'])) {
        $site_config['ge']['headerTitle'] = $_POST['headerTitle_ge'] ?? '';
        $site_config['ge']['headerSubtitle'] = $_POST['headerSubtitle_ge'] ?? '';
        $site_config['ge']['catalogSubtitle'] = $_POST['catalogSubtitle_ge'] ?? '';
        $site_config['ge']['disclaimer'] = $_POST['disclaimer_ge'] ?? '';
        $site_config['ge']['siteDescription'] = $_POST['siteDescription_ge'] ?? ($site_config['ge']['siteDescription'] ?? '');
        $site_config['ge']['accordionTitle'] = $_POST['accordionTitle_ge'] ?? ($site_config['ge']['accordionTitle'] ?? '');
        
        $site_config['en']['headerTitle'] = $_POST['headerTitle_en'] ?? '';
        $site_config['en']['headerSubtitle'] = $_POST['headerSubtitle_en'] ?? '';
        $site_config['en']['catalogSubtitle'] = $_POST['catalogSubtitle_en'] ?? '';
        $site_config['en']['disclaimer'] = $_POST['disclaimer_en'] ?? '';
        $site_config['en']['siteDescription'] = $_POST['siteDescription_en'] ?? ($site_config['en']['siteDescription'] ?? '');
        $site_config['en']['accordionTitle'] = $_POST['accordionTitle_en'] ?? ($site_config['en']['accordionTitle'] ?? '');
        $site_config['contact'] = [
            'email' => filter_var(trim((string)($_POST['contact_email'] ?? '')), FILTER_VALIDATE_EMAIL) ?: ($site_config['contact']['email'] ?? ''),
            'phone_display' => trim((string)($_POST['contact_phone_display'] ?? '')),
            'phone_href' => preg_replace('/[^+0-9]/', '', (string)($_POST['contact_phone_href'] ?? '')),
            'address_ge' => trim((string)($_POST['contact_address_ge'] ?? '')),
            'address_en' => trim((string)($_POST['contact_address_en'] ?? '')),
            'website' => trim((string)($_POST['contact_website'] ?? '')),
        ];
        save_json(CONFIG_PATH, $site_config);
        $message = 'საიტის პარამეტრები წარმატებით განახლდა!';
    }
    
    // SITE CONTROLS: feature flags and SEO
    if (isset($_POST['save_site_controls'])) {
        $featureKeys = ['add_place','companion','scanner','assistant','navigator','messages','hub_services','projects','onboarding','pin_hints'];
        foreach ($featureKeys as $key) $site_config['features'][$key] = isset($_POST['feature_' . $key]);
        foreach (['ge','en'] as $lang) {
            $site_config['seo'][$lang] = [
                'title' => trim((string)($_POST['seo_' . $lang . '_title'] ?? '')),
                'description' => trim((string)($_POST['seo_' . $lang . '_description'] ?? '')),
                'keywords' => trim((string)($_POST['seo_' . $lang . '_keywords'] ?? '')),
                'og_title' => trim((string)($_POST['seo_' . $lang . '_og_title'] ?? '')),
                'og_description' => trim((string)($_POST['seo_' . $lang . '_og_description'] ?? '')),
            ];
        }
        save_json(CONFIG_PATH, $site_config);
        $message = 'Site controls updated successfully!';
    }
    // LEGAL CONTENT
    if (isset($_POST['save_legal_content'])) {
        $allowed = '<h1><h2><h3><h4><p><ul><ol><li><strong><b><em><i><a><code><br><hr><blockquote><table><thead><tbody><tr><th><td><span><div>';
        foreach (['privacy','terms'] as $page) foreach (['ge','en'] as $lang) {
            $html = strip_tags((string)($_POST['legal_' . $page . '_' . $lang] ?? ''), $allowed);
            $html = preg_replace('/\s+on[a-z]+\s*=\s*(["\']).*?\1/isu', '', $html);
            $html = preg_replace('/javascript\s*:/iu', '', $html);
            $site_config['legal'][$page][$lang] = $html;
        }
        save_json(CONFIG_PATH, $site_config);
        $message = 'Legal pages updated successfully!';
    }
    // INTERFACE TRANSLATIONS
    if (isset($_POST['save_translations'])) {
        $postedTranslations = is_array($_POST['translations'] ?? null) ? $_POST['translations'] : [];
        foreach (['ge','en'] as $lang) foreach (($site_config['translations'][$lang] ?? []) as $key => $current) {
            if (isset($postedTranslations[$lang][$key])) {
                $value = (string)$postedTranslations[$lang][$key];
                $value = preg_replace('/<\s*script\b[^>]*>.*?<\s*\/\s*script\s*>/isu', '', $value);
                $value = preg_replace('/\s+on[a-z]+\s*=\s*(["\']).*?\1/isu', '', $value);
                $site_config['translations'][$lang][$key] = $value;
            }
        }
        save_json(CONFIG_PATH, $site_config);
        $message = 'Interface translations updated successfully!';
    }
    // AI ORGANIZATION KNOWLEDGE
    if (isset($_POST['save_ai_content'])) {
        foreach (['ge','en'] as $lang) {
            $site_config['ai_content'][$lang] = trim(strip_tags((string)($_POST['ai_content_' . $lang] ?? '')));
        }
        save_json(CONFIG_PATH, $site_config);
        $message = 'AI content updated successfully!';
    }
    // 7. DELETE AI SCAN REPORT
    if (isset($_POST['delete_scan_id'])) {
        require_once dirname(__DIR__) . '/scan-photo-storage.php';
        try {
            $id = $_POST['delete_scan_id'];
            if (!is_string($id)) throw new InvalidArgumentException();
            imv_scan_delete_report(manager_db(), $id);
            $scans = MapsStore::read(SCANS_PATH);
            $message = 'სკანირების რეპორტი წარმატებით წაიშალა!';
        } catch (Throwable $error) {
            error_log('Scanner report deletion failed');
            $message = 'სკანირების რეპორტი ვერ წაიშალა. სცადეთ ხელახლა.';
            $msg_type = 'error';
        }
    }
    
    // 8. DELETE VOLUNTEER REQUEST
    if (isset($_POST['delete_request_id'])) {
        $del_req_id = $_POST['delete_request_id'];
        $volunteer_requests = array_filter($volunteer_requests, function($r) use ($del_req_id) {
            return $r['id'] !== $del_req_id;
        });
        $volunteer_requests = array_values($volunteer_requests);
        save_json(REQUESTS_PATH, $volunteer_requests);
        $message = 'მოთხოვნა წარმატებით წაიშალა!';
    }

    // 9. SAVE/EDIT VOLUNTEER REQUEST
    if (isset($_POST['save_volunteer_request'])) {
        $fields = ['meeting_point', 'date_time', 'assistance_type', 'status', 'volunteer_id',
            'volunteer_name', 'volunteer_phone', 'volunteer_confirmed_complete', 'requester_confirmed_complete'];
        try {
            ee_save_mission((string)($_POST['req_id'] ?? ''), array_intersect_key($_POST, array_fill_keys($fields, true)), $users, $places, true);
            $volunteer_requests = MapsStore::read(REQUESTS_PATH);
            $message = 'მოთხოვნა წარმატებით განახლდა!';
        } catch (Throwable $error) {
            $message = $error instanceof DomainException || $error instanceof InvalidArgumentException
                ? $error->getMessage() : 'მოთხოვნის განახლება ვერ მოხერხდა.';
            $msg_type = 'error';
            error_log('Manager mission save: ' . $error->getMessage());
        }
    }

    // 10. SAVE/EDIT USER
    if (isset($_POST['save_user'])) {
        $u_id = $_POST['u_id'] ?? '';
        $full_name = $_POST['full_name'] ?? '';
        $username = $_POST['username'] ?? '';
        $phone = $_POST['phone'] ?? '';
        $age = intval($_POST['age'] ?? 0);
        $role = $_POST['role'] ?? 'requester';
        
        foreach ($users as &$u) {
            if ($u['id'] === $u_id) {
                $u['full_name'] = $full_name;
                $u['username'] = $username;
                $u['phone'] = $phone;
                $u['age'] = $age;
                $u['role'] = $role;
                break;
            }
        }
        save_json(USERS_PATH, $users);
        $message = 'მომხმარებელი წარმატებით განახლდა!';
    }

    // 11. DELETE USER
    if (isset($_POST['delete_user_id'])) {
        $del_u_id = $_POST['delete_user_id'];
        $users = array_values(array_filter($users, function($u) use ($del_u_id) {
            return $u['id'] !== $del_u_id;
        }));
        save_json(USERS_PATH, $users);
        $message = 'მომხმარებელი წარმატებით წაიშალა!';
    }

    // 12. DELETE REVIEW
    if (isset($_POST['delete_review_id'])) {
        require_once dirname(__DIR__).'/volunteer-review-service.php';
        vr_moderate(manager_db(),'manager:'.(string)($_SESSION['user_id']??'admin'),(string)$_POST['delete_review_id'],'hidden','Legacy delete action converted to reversible hiding');
        $message='შეფასება დამალულია; ჩანაწერი და ისტორია შენარჩუნებულია.';
    }

    // 13. SAVE EMAIL TEMPLATE
    if (isset($_POST['save_email_template'])) {
        $template_key = $_POST['template_key'] ?? '';
        $subject = $_POST['subject'] ?? '';
        $body = $_POST['body'] ?? '';
        
        if (isset($templates[$template_key])) {
            $templates[$template_key]['subject'] = $subject;
            $templates[$template_key]['body'] = $body;
            save_json(TEMPLATES_PATH, $templates);
            $message = 'შაბლონი წარმატებით შეინახა!';
        } else {
            $message = 'შაბლონი ვერ მოიძებნა!';
            $msg_type = 'error';
        }
    }
    
    // 14. SEND NEWSLETTER
    if (isset($_POST['send_newsletter'])) {
        $subject = $_POST['newsletter_subject'] ?? '';
        $body = $_POST['newsletter_body'] ?? '';
        $role_filter = $_POST['recipient_role'] ?? 'all';
        
        require_once '../mail_helper.php';
        
        $sent_count = 0;
        $failed_count = 0;
        
        foreach ($users as $u) {
            if (empty($u['email'])) continue;
            
            // Filter by role
            if ($role_filter !== 'all' && $u['role'] !== $role_filter) {
                continue;
            }
            
            // Replace general placeholders like {full_name} for each user
            $user_body = str_replace('{full_name}', htmlspecialchars($u['full_name']), $body);
            $user_body = str_replace('{role}', ($u['role'] === 'volunteer' ? 'მოხალისე' : 'შშმ პირი'), $user_body);
            $user_body = str_replace('{year}', date('Y'), $user_body);
            
            $user_subject = str_replace('{full_name}', htmlspecialchars($u['full_name']), $subject);
            
            if (send_system_email($u['email'], $user_subject, $user_body)) {
                $sent_count++;
            } else {
                $failed_count++;
            }
        }
        
        $message = "მეილი წარმატებით გაეგზავნა {$sent_count} მომხმარებელს. შეცდომა: {$failed_count}";
        if ($failed_count > 0 && $sent_count === 0) {
            $msg_type = 'error';
        }
    }

    // 15. APPROVE PLACE REQUEST (CONFIRM PAYMENT)
    if (isset($_POST['approve_place_request_id'])) {
        $req_id = $_POST['approve_place_request_id'];
        $found = false;
        foreach ($place_requests as &$r) {
            if ($r['id'] === $req_id) {
                if (($r['created_by'] ?? '') === 'business_page') {
                    $message = 'ბიზნესის საკონტაქტო განაცხადი ავტომატურად ვერ გამოქვეყნდება.';
                    $msg_type = 'error';
                    $found = true;
                    break;
                }
                if ($r['payment_status'] === 'paid') {
                    $message = 'გადახდა უკვე დადასტურებულია ამ განაცხადისთვის!';
                    $msg_type = 'error';
                    $found = true;
                    break;
                }
                
                $r['payment_status'] = 'paid';
                $found = true;
                
                // Add all addresses to places (osm_places.json)
                foreach ($r['addresses'] as $addr) {
                    $next_id = 1;
                    foreach ($places as $p) {
                        if ($p['id'] >= $next_id) {
                            $next_id = $p['id'] + 1;
                        }
                    }
                    
                    $new_place = [
                        'id' => $next_id,
                        'category' => $addr['category'],
                        'titleGE' => $addr['titleGE'],
                        'titleEN' => $addr['titleEN'],
                        'addressGE' => $addr['addressGE'],
                        'addressEN' => $addr['addressEN'],
                        'lat' => floatval($addr['lat']),
                        'lng' => floatval($addr['lng']),
                        'features' => $addr['features'],
                        'googleMapsLink' => "https://www.google.com/maps/search/?api=1&query=" . floatval($addr['lat']) . "," . floatval($addr['lng']),
                        'photo' => imv_publish_place_request_photo($addr['photo'] ?? null),
                        'likes' => 0,
                        'dislikes' => 0,
                        'rating' => 5.0,
                        'verified' => false,
                        'userSubmitted' => false
                    ];
                    $places[] = $new_place;
                }
                
                save_json(DB_PATH, $places);
                $message = 'გადახდა დადასტურდა და ფილიალები წარმატებით დაემატა რუკაზე!';
                break;
            }
        }
        
        if ($found && $msg_type === 'success') {
            save_json(PLACE_REQUESTS_PATH, $place_requests);
        } else if (!$found) {
            $message = 'განაცხადი ვერ მოიძებნა!';
            $msg_type = 'error';
        }
    }

    // 16. REJECT PLACE REQUEST
    if (isset($_POST['reject_place_request_id'])) {
        $req_id = $_POST['reject_place_request_id'];
        $found = false;
        foreach ($place_requests as &$r) {
            if ($r['id'] === $req_id) {
                $r['payment_status'] = 'rejected';
                $found = true;
                $message = 'განაცხადი უარყოფილია!';
                break;
            }
        }
        if ($found) {
            save_json(PLACE_REQUESTS_PATH, $place_requests);
        } else {
            $message = 'განაცხადი ვერ მოიძებნა!';
            $msg_type = 'error';
        }
    }

    // 17. DELETE PLACE REQUEST
    if (isset($_POST['delete_place_request_id'])) {
        $req_id = $_POST['delete_place_request_id'];
        $place_requests = array_values(array_filter($place_requests, function($r) use ($req_id) {
            return $r['id'] !== $req_id;
        }));
        save_json(PLACE_REQUESTS_PATH, $place_requests);
        $message = 'განაცხადი წარმატებით წაიშალა!';
    }

    // 18. SAVE MANUAL AGREEMENT & INVOICE REQUEST (ADD TO PAID REQUESTS LIST)
    if (isset($_POST['save_manual_agreement'])) {
        $code = trim($_POST['code'] ?? '');
        if (empty($code)) {
            $code = 'IHM-' . strtoupper(bin2hex(random_bytes(8)));
        }
        
        $org_name = trim($_POST['company_name'] ?? '');
        $company_type = trim($_POST['company_type'] ?? 'შპს');
        $company_id = trim($_POST['company_id'] ?? '');
        $director_name = trim($_POST['director_name'] ?? '');
        $address = trim($_POST['address'] ?? '');
        $email = trim($_POST['email'] ?? '');
        $phone = trim($_POST['phone'] ?? '');
        $amount = trim($_POST['amount'] ?? (string)($site_config['business']['annual_fee'] ?? 35));
        $bank_name = trim($_POST['bank_name'] ?? '');
        $iban = trim($_POST['iban'] ?? '');
        
        if (!empty($org_name)) {
            $found_idx = -1;
            foreach ($place_requests as $idx => $r) {
                if (($r['invoice_code'] ?? '') === $code) {
                    $found_idx = $idx;
                    break;
                }
            }
            
            if ($found_idx >= 0) {
                $place_requests[$found_idx]['org_name'] = $org_name;
                $place_requests[$found_idx]['company_type'] = $company_type;
                $place_requests[$found_idx]['company_id'] = $company_id;
                $place_requests[$found_idx]['contact_name'] = $director_name;
                $place_requests[$found_idx]['address'] = $address;
                $place_requests[$found_idx]['contact_email'] = $email;
                $place_requests[$found_idx]['contact_phone'] = $phone;
                $place_requests[$found_idx]['amount'] = $amount;
                if (!empty($bank_name)) $place_requests[$found_idx]['bank_name'] = $bank_name;
                if (!empty($iban)) $place_requests[$found_idx]['iban'] = $iban;
                $message = "განაცხადი ინვოისით #{$code} წარმატებით განახლდა ფასიან განაცხადებში!";
            } else {
                $new_entry = [
                    'id' => 'pr_' . bin2hex(random_bytes(16)),
                    'invoice_code' => $code,
                    'org_name' => $org_name,
                    'company_type' => $company_type,
                    'company_id' => $company_id,
                    'contact_name' => $director_name,
                    'address' => $address,
                    'contact_email' => $email,
                    'contact_phone' => $phone,
                    'amount' => $amount,
                    'bank_name' => $bank_name,
                    'iban' => $iban,
                    'created_by' => 'admin',
                    'payment_status' => 'pending',
                    'timestamp' => time(),
                    'addresses' => []
                ];
                array_unshift($place_requests, $new_entry);
                $message = "ახალი კომპანია \"{$org_name}\" (ინვოისი #{$code}) დაემატა ფასიან განაცხადებში!";
            }
            save_json(PLACE_REQUESTS_PATH, $place_requests);
        } else {
            $message = "გთხოვთ მიუთითოთ კომპანიის დასახელება!";
            $msg_type = "error";
        }
    }

    // 19. TOGGLE B2B OFFER SENT STATUS
    if (isset($_POST['toggle_b2b_offer_sent_id'])) {
        $toggle_id = intval($_POST['toggle_b2b_offer_sent_id']);
        foreach ($b2b_companies as &$c) {
            if (intval($c['id'] ?? 0) === $toggle_id) {
                $c['offer_sent'] = !($c['offer_sent'] ?? false);
                $c['offer_sent_at'] = $c['offer_sent'] ? date('Y-m-d H:i') : null;
                break;
            }
        }
        unset($c);
        save_json(B2B_COMPANIES_PATH, $b2b_companies);
        $message = 'შეთავაზების სტატუსი წარმატებით განახლდა!';
    }

    // 20. IMPORT B2B COMPANIES FROM CSV FILE
    if (isset($_POST['import_b2b_csv_action']) && isset($_FILES['b2b_csv_file'])) {
        $file = $_FILES['b2b_csv_file'];
        if ($file['error'] === UPLOAD_ERR_OK && is_uploaded_file($file['tmp_name'])) {
            $handle = fopen($file['tmp_name'], 'r');
            if ($handle !== false) {
                // Check UTF-8 BOM
                $bom = fread($handle, 3);
                if ($bom !== "\xEF\xBB\xBF") {
                    rewind($handle);
                }
                
                $header = fgetcsv($handle, 1000, ',');
                $new_b2b = [];
                $id_counter = 1;
                
                while (($row = fgetcsv($handle, 1000, ',')) !== false) {
                    if (count($row) >= 3) {
                        $name = trim($row[1] ?? $row[0]);
                        $cat = trim($row[2] ?? 'ზოგადი');
                        $city = trim($row[3] ?? 'თბილისი');
                        $email = trim($row[4] ?? '');
                        $phone = trim($row[5] ?? '');
                        $website = trim($row[6] ?? '');
                        
                        if (!empty($name) && strpos($email, '@') !== false) {
                            $new_b2b[] = [
                                'id' => $id_counter++,
                                'org_name' => $name,
                                'category' => $cat,
                                'city' => $city,
                                'email' => $email,
                                'phone' => $phone,
                                'website' => $website,
                                'offer_sent' => false,
                                'offer_sent_at' => null
                            ];
                        }
                    }
                }
                fclose($handle);
                
                if (count($new_b2b) > 0) {
                    $b2b_companies = $new_b2b;
                    save_json(B2B_COMPANIES_PATH, $b2b_companies);
                    $message = "წარმატებით იმპორტირდა " . count($new_b2b) . " რეალური კომპანია CSV ფაილიდან!";
                } else {
                    $message = "CSV ფაილში ვალიდური მონაცემები ვერ მოიძებნა!";
                    $msg_type = "error";
                }
            }
        }
    }
}
