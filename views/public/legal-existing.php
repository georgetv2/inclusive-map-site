<?php $shellPart='start'; require __DIR__.'/legal-shell.php';
$legalLang=$is_en?'en':'ge';
$legalHtml=(string)($siteSettings['legal'][$pageSlug][$legalLang]??'');
$contact=$siteSettings['contact']??[]; $business=$siteSettings['business']??[];
$replacements=[
 '{{contact_email}}'=>$esc($contact['email']??'info@inclusivehub.ge'),
 '{{contact_phone}}'=>$esc($contact['phone_display']??''),
 '{{contact_phone_href}}'=>$esc($contact['phone_href']??''),
 '{{organization_id}}'=>$esc($business['organization_id']??''),
 '{{organization_name}}'=>$esc($business['organization_name']??''),
 '{{address}}'=>$esc($contact[$is_en?'address_en':'address_ge']??''),
 '{{website}}'=>$esc($contact['website']??''),
];
$legalHtml=strtr($legalHtml,$replacements);
if($pageSlug==='terms') {
  $legalHtml=str_replace('ადმინისტრაცია მუდმივად ამოწმებს რუკაზე დატანილ ობიექტებსა და მოხალისეთა პროფილებს', 'ადმინისტრაცია განიხილავს მოწოდებულ ინფორმაციას, ხოლო დამოუკიდებელი შემოწმება მხოლოდ ცალკე მითითებული ვერიფიკაციის შემთხვევაში ტარდება', $legalHtml);
  $legalHtml=str_replace('our team continuously verifies accessible venues and monitors companion requests', 'we review submitted information, while independent accessibility checks take place only where a separate verification status is shown', $legalHtml);
}
if ($pageSlug === 'privacy') $legalHtml = str_replace('https://maps.inclusivehub.ge', 'https://inclusivemap.app', $legalHtml);
// The page hero supplies the top-level heading for managed policy content.
$legalHtml = preg_replace('/<(\/?)[hH]1(?=[\s>])/', '<$1h2', $legalHtml);
echo $legalHtml;
if($pageSlug==='privacy'): ?>
<h2><?php echo $is_en?'Map analytics and AI':'რუკის ანალიტიკა და AI'; ?></h2>
<p><?php echo $is_en?'The map does not load Google Analytics. When you choose to use an AI feature, the text or photo you submit is sent to Google Gemini to generate a response. Avoid submitting contact details, medical information or images of identifiable people. The web assistant keeps its conversation in the open page and clears it when you sign out.':'რუკაზე Google Analytics არ იტვირთება. AI ფუნქციის გამოყენებისას თქვენ მიერ გაგზავნილი ტექსტი ან ფოტო პასუხის მოსამზადებლად Google Gemini-ს გადაეცემა. მოერიდეთ საკონტაქტო მონაცემების, სამედიცინო ინფორმაციისა და ამოსაცნობი ადამიანების ფოტოების გაგზავნას. ვებ ასისტენტის საუბარი ღია გვერდზე რჩება და ანგარიშიდან გამოსვლისას იწმინდება.'; ?></p>
<h2><?php echo $is_en?'Venue and companion information':'ობიექტებისა და მეგზურის შესახებ ინფორმაცია'; ?></h2>
<p><?php echo $is_en?'A venue or verification request may include the contact person’s name, phone number, email address, venue photos and accessibility evidence. A companion request may include the meeting place and time and information needed to coordinate the request. Please share only information needed for the service and avoid sensitive details in public reviews or photos.':'ობიექტის დამატების ან ვერიფიკაციის მოთხოვნა შეიძლება შეიცავდეს საკონტაქტო პირის სახელს, ტელეფონს, ელფოსტას, ობიექტის ფოტოებსა და ადაპტაციის მტკიცებულებებს. მეგზურის მოთხოვნა შეიძლება შეიცავდეს შეხვედრის ადგილს, დროსა და კოორდინაციისთვის აუცილებელ ინფორმაციას. მოგვაწოდეთ მხოლოდ სერვისისთვის საჭირო ინფორმაცია და საჯარო შეფასებებსა თუ ფოტოებში მოერიდეთ მგრძნობიარე მონაცემების გამოქვეყნებას.'; ?></p>
<?php else: ?>
<h2><?php echo $is_en?'Venue information and verification':'ობიექტის ინფორმაცია და ვერიფიკაცია'; ?></h2>
<p><?php echo $is_en?'Adding or editing a venue is free. Submitted changes are reviewed before publication. A listing or user-submitted photo does not mean that Inclusive Hub has independently verified accessibility. A verification status applies only to the features and method identified in that status; conditions may change after review. Check critical accessibility details with the venue before visiting.':'ობიექტის დამატება და რედაქტირება უფასოა. გამოგზავნილი ცვლილებები გამოქვეყნებამდე მოწმდება. რუკაზე არსებობა ან მომხმარებლის ფოტო არ ნიშნავს, რომ Inclusive Hub-მა ხელმისაწვდომობა დამოუკიდებლად გადაამოწმა. ვერიფიკაციის სტატუსი ეხება მხოლოდ მასში მითითებულ პირობებსა და შემოწმების მეთოდს; მდგომარეობა შემდგომ შეიძლება შეიცვალოს. ვიზიტამდე თქვენთვის მნიშვნელოვანი დეტალები თავად ობიექტთანაც გადაამოწმეთ.'; ?></p>
<h2><?php echo $is_en?'Companion service':'მეგზურის სერვისი'; ?></h2>
<p><?php echo $is_en?'A companion request is sent to available volunteers using the meeting details you provide. Sending a request does not guarantee that a volunteer will be available or that the journey will be completed. Agree on the meeting arrangements before setting out. Volunteers provide practical navigation and mobility support within the agreed request; the service is not emergency, medical or professional care. In an emergency, contact the relevant emergency service.':'მეგზურის მოთხოვნა თქვენ მიერ მითითებული შეხვედრის დეტალებით ხელმისაწვდომ მოხალისეებს ეგზავნება. მოთხოვნის გაგზავნა არ იძლევა გარანტიას, რომ მოხალისე გამოჩნდება ან გადაადგილება შესრულდება. გასვლამდე შეხვედრის დეტალები შეათანხმეთ. მოხალისე შეთანხმებული მოთხოვნის ფარგლებში პრაქტიკულ დახმარებას უწევს გადაადგილებასა და გზის პოვნაში; ეს არ არის გადაუდებელი, სამედიცინო ან პროფესიული მოვლის სერვისი. გადაუდებელ შემთხვევაში მიმართეთ შესაბამის სამსახურს.'; ?></p>
<p><?php echo $is_en?'Treat volunteers and other users respectfully. Provide accurate meeting information and cancel a request you no longer need. Do not use the service to solicit payment or share another person’s information without permission.':'პატივი ეცით მოხალისეებსა და სხვა მომხმარებლებს. მიუთითეთ ზუსტი შეხვედრის ინფორმაცია და გააუქმეთ მოთხოვნა, რომელიც აღარ გჭირდებათ. ნუ გამოიყენებთ სერვისს თანხის მოთხოვნისთვის და ნუ გააზიარებთ სხვა პირის ინფორმაციას მისი თანხმობის გარეშე.'; ?></p>
<?php endif; $shellPart='end'; require __DIR__.'/legal-shell.php'; ?>
