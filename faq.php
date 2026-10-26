<?php $pageSlug='faq'; $shellPart='start'; require __DIR__.'/views/public/legal-shell.php';
$faqs=$is_en ? [
['Is adding a venue free?','Yes. Anyone, including a business, may suggest a venue or an edit for free. We review submissions before publication.'],
['How can I find a place that meets my needs?','Search the map by place or location, then narrow the results by city, category and the accessibility features shown in the filters. You can explore places on the map or in the list.'],
['What do the accessibility filters mean?','A filter shows places where that feature is recorded in the venue information. Open a place to review its details and photos. If a feature is essential to your visit, confirm it with the venue before travelling.'],
['Where does the accessibility information come from?','Place information can come from publicly available sources, venue submissions and community contributions. Submitted updates are reviewed. Only a separately marked verification means our team has independently checked the stated features.'],
['Does a venue on the map mean it is verified?','No. A verified status is shown separately and applies only to the conditions actually reviewed. Check important details with the venue before visiting.'],
['How can I correct accessibility information?','Use the venue details or the business request form to send updated information and, when possible, photos of the relevant feature.'],
['Can I add or update a venue with photos?','Yes. Use the free business form to add a venue or propose changes to an existing one. Add a venue photo and, where relevant, photos showing the accessibility features. Our team reviews submissions before they appear on the map.'],
['How do I request a companion?','Open a venue on the map, choose “Request Companion”, and enter the meeting place and time. The request is offered to available volunteers; a match is not guaranteed.'],
['What can a companion help with?','A volunteer can help with navigation and mobility for the agreed request. This is not medical, emergency or professional care. Agree on practical details before the journey.'],
['What if my companion plans change?','Update or cancel your request as soon as possible so the volunteer has accurate information.'],
['How can I report a problem?','Send the venue link or page address and a short description to info@inclusivehub.ge.']
] : [
['ობიექტის დამატება ფასიანია?','არა. ობიექტის დამატების ან ცვლილების შეთავაზება ყველასთვის, მათ შორის ბიზნესისთვის, უფასოა. განაცხადს გამოქვეყნებამდე განვიხილავთ.'],
['როგორ ვიპოვო ჩემთვის შესაფერისი ობიექტი?','მოძებნეთ ობიექტი ან ადგილი რუკაზე, შემდეგ შედეგები შეავიწროეთ ქალაქის, კატეგორიისა და ადაპტაციის ფილტრებით. ობიექტების ნახვა შეგიძლიათ რუკაზეც და სიაშიც.'],
['რას ნიშნავს ადაპტაციის ფილტრები?','ფილტრი აჩვენებს ობიექტებს, რომელთა მონაცემებში შესაბამისი პირობაა მითითებული. დეტალები და ფოტოები თავად ობიექტის გვერდზე ნახეთ. თუ რომელიმე პირობა თქვენთვის აუცილებელია, ვიზიტამდე ობიექტთანაც გადაამოწმეთ.'],
['საიდან მოდის ინფორმაცია ობიექტების ადაპტაციის შესახებ?','ინფორმაცია შეიძლება ეფუძნებოდეს საჯაროდ ხელმისაწვდომ წყაროებს, ობიექტის წარმომადგენლის განაცხადს ან მომხმარებლების მიერ მოწოდებულ მონაცემებს. გამოგზავნილ ცვლილებებს განვიხილავთ. ჩვენი გუნდის დამოუკიდებელ შემოწმებას მხოლოდ ცალკე მითითებული ვერიფიკაცია ნიშნავს.'],
['რუკაზე არსებული ობიექტი ვერიფიცირებულია?','აუცილებლად არა. ვერიფიკაციის სტატუსი ცალკე ჩანს და მხოლოდ რეალურად შემოწმებულ პირობებს ეხება. ვიზიტამდე მნიშვნელოვანი დეტალები ობიექტთანაც გადაამოწმეთ.'],
['როგორ შევასწორო ადაპტაციის ინფორმაცია?','ობიექტის დეტალებიდან ან ბიზნესის ფორმით მოგვაწოდეთ განახლებული ინფორმაცია და, შესაძლებლობის შემთხვევაში, შესაბამისი ფოტოც.'],
['შემიძლია ობიექტი ან ცვლილება ფოტოებით გამოვაგზავნო?','დიახ. უფასო ბიზნესის ფორმით შეგიძლიათ ახალი ობიექტის დამატება ან არსებული მონაცემების განახლების შეთავაზება. დაურთეთ ობიექტის ფოტო და, საჭიროებისამებრ, ადაპტაციის პირობების ამსახველი ფოტოები. რუკაზე გამოჩენამდე განაცხადს ჩვენი გუნდი განიხილავს.'],
['როგორ მოვითხოვო მეგზური?','რუკაზე გახსენით ობიექტი, დააჭირეთ „მოითხოვე მეგზური“ და მიუთითეთ შეხვედრის ადგილი და დრო. მოთხოვნა ხელმისაწვდომ მოხალისეებს გაეგზავნება; მოხალისის გამოჩენა გარანტირებული არ არის.'],
['რაში მეხმარება მეგზური?','მოხალისე შეთანხმებული მოთხოვნის ფარგლებში გეხმარებათ გზის პოვნასა და გადაადგილებაში. ეს არ არის სამედიცინო, გადაუდებელი ან პროფესიული მოვლის სერვისი. გასვლამდე პრაქტიკული დეტალები შეათანხმეთ.'],
['თუ მეგზურთან შეხვედრის გეგმა შეიცვალა?','რაც შეიძლება მალე განაახლეთ ან გააუქმეთ მოთხოვნა, რათა მოხალისეს სწორი ინფორმაცია ჰქონდეს.'],
['როგორ შეგატყობინოთ შეცდომა?','ობიექტის ბმული ან გვერდის მისამართი და პრობლემის მოკლე აღწერა მოგვწერეთ info@inclusivehub.ge-ზე.']
]; foreach($faqs as $item): ?><details><summary><?php echo $esc($item[0]); ?></summary><p><?php echo $esc($item[1]); ?></p></details><?php endforeach; $shellPart='end'; require __DIR__.'/views/public/legal-shell.php'; ?>
