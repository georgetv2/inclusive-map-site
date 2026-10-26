// App State
let currentLanguage = (typeof window !== 'undefined' && window.INITIAL_LANGUAGE) ? window.INITIAL_LANGUAGE : ((typeof window !== 'undefined' && (window.location.pathname.startsWith('/en') || window.location.search.includes('lang=en') || (typeof document !== 'undefined' && document.cookie.includes('user_lang=en')))) ? 'en' : 'ge');
let activeCategory = 'all';
let activeCategories = [];
window.activeCategories = activeCategories;
let activeFeatures = [];
let searchQuery = '';
let activeCity = '';
let aiRecommendedPlaceIds = null;
let isMobileListView = false; // default map view on mobile
let isVolunteerMode = false;
let map, markersGroup, currentTileLayer;
let activePlaceId = null;
let placeMarkers = {};
let userLocation = null;
let userLocationMarker = null;
let userLocationCircle = null;
let nearMeRadiusKm = (() => {
  const saved = Number(localStorage.getItem('inclusivehub_near_me_radius_km'));
  return Number.isFinite(saved) && saved >= 0.5 && saved <= 20 ? saved : 2;
})();
let nearMeRadiusRenderTimer = null;

// Translations Dictionary
const t = {
  ge: {
    headerTitle: "ინკლუზიური რუკა",
    headerSubtitle: "ადაპტირებული ადგილების კატალოგი",
    catalogSubtitle: "შშმ ადაპტირებული ადგილების კატალოგი",
    backToSite: "საიტზე დაბრუნება",
    searchPlaceholder: "ძიება",
    catAll: "ყველა",
    catCafe: "კვება",
    catPark: "პარკი/ბაღი",
    catMuseum: "მუზეუმი",
    catHotel: "სასტუმრო",
    catMall: "სავაჭრო ცენტრი",
    catShop: "მაღაზიები",
    catPharmacy: "აფთიაქები",
    catBeauty: "სილამაზის სალონი",
    catClinic: "ამბულატორიული კლინიკები",
    catDentist: "სტომატოლოგიური კლინიკები",
    catBank: "ბანკები",
    catCinema: "კინოთეატრი",
    catSchool: "სკოლები",
    catKindergarten: "საბავშვო ბაღები",
    catEntertainment: "გასართობი ცენტრი",
    catExchange: "სავალუტო ჯიხური",
    catNotary: "სანოტარო ბიუროები",
    catLibrary: "ბიბლიოთეკები",
    catMetro: "მეტრო",
    catOther: "სხვა",
    ramp: "პანდუსი / ადაპტირებული შესასვლელი",
    toilet: "ადაპტირებული სველი წერტილი",
    parking: "პარკინგი შშმ პირებისთვის",
    path: "ადაპტირებული ბილიკი",
    braille: "ადაპტირებული ბილიკი",
    showOnMap: "რუკაზე ჩვენება",
    openGoogleMaps: "რუკის გახსნა",
    noResults: "შედეგები ვერ მოიძებნა",
    viewMap: "რუკის ჩვენება",
    viewList: "სიის ჩვენება",
    disclaimer: "საიტი მუშაობს სატესტო რეჟიმში. საიტზე განთავსებული ინფორმაცია ობიექტების შშმ ადაპტაციის შესახებ აღებულია Google Maps-დან (maps.google.com).",
    filterRamp: "პანდუსი",
    filterToilet: "საპირფარეშო",
    filterParking: "პარკინგი",
    filterPath: "ბილიკი",
    filterBraille: "ბილიკი",
    filterFeaturesLabel: "ადაპტაციის ტიპი",
    filterCategoriesLabel: "კატეგორია",
    shareBtn: "გაზიარება",
    addPlaceBtn: "ბიზნესისთვის",
    addPlaceTitle: "ახალი ადაპტირებული ადგილის დამატება",
    labelNameGe: "დასახელება (ქართულად)",
    labelNameEn: "დასახელება (ინგლისურად)",
    labelAddressGe: "მისამართი (ქართულად)",
    labelAddressEn: "მისამართი (ინგლისურად)",
    labelCategory: "კატეგორია",
    labelLocation: "ლოკაცია (კოორდინატები)",
    btnGetLocation: "ჩემი ლოკაცია",
    labelPhotoUrl: "ფოტოს ბმული (არასავალდებულო)",
    submitBtn: "გაგზავნა",
    cancelBtn: "გაუქმება",
    successMsg: "მადლობა! თქვენი განაცხადი მიღებულია და გამოჩნდება ვერიფიკაციის შემდეგ.",
    siteDescription: "ინკლუზიური რუკა შეიქმნა იმისათვის, რომ შშმ პირებმა მარტივად მოძებნონ ადაპტირებული, ხელმისაწვდომი სივრცეები და იპოვონ მეგზური, რომელიც დანიშნულების ადგილამდე მისვლაში დაეხმარებათ.<br><br>პროექტში ჩართვა მოხალისეებსაც შეუძლიათ: დარეგისტრირდით მეგზურად, დაეხმარეთ სხვებს გადაადგილებაში ან თავად მონიშნეთ ახალი ადაპტირებული ადგილები რუკაზე.",
    accordionTitle: "რა არის ინკლუზიური რუკა?"
  },
  en: {
    headerTitle: "Inclusive Maps",
    headerSubtitle: "Directory of Accessible Places",
    catalogSubtitle: "Directory of PWD Accessible Places",
    backToSite: "Back to Main Site",
    searchPlaceholder: "Search",
    catAll: "All",
    catCafe: "Food & drink",
    catPark: "Park/Garden",
    catMuseum: "Museum",
    catHotel: "Hotel",
    catMall: "Shopping Mall",
    catShop: "Shops",
    catPharmacy: "Pharmacies",
    catBeauty: "Beauty Salon",
    catClinic: "Ambulatory Clinics",
    catDentist: "Dental Clinics",
    catBank: "Banks",
    catCinema: "Cinema",
    catSchool: "Schools",
    catKindergarten: "Kindergartens",
    catEntertainment: "Entertainment Center",
    catExchange: "Currency Exchange",
    catNotary: "Notary Offices",
    catLibrary: "Libraries",
    catMetro: "Metro",
    catOther: "Other",
    ramp: "Access Ramp / Entrance",
    toilet: "Accessible Toilet",
    parking: "Adapted Parking Space",
    path: "Accessible Path",
    braille: "Accessible Path",
    showOnMap: "Show on Map",
    openGoogleMaps: "Open Maps",
    noResults: "No locations found",
    viewMap: "Show Map",
    viewList: "Show List",
    disclaimer: "The site is running in test mode. Information about PWD accessibility for locations is sourced from Google Maps (maps.google.com).",
    filterRamp: "Ramp",
    filterToilet: "Toilet",
    filterParking: "Parking",
    filterPath: "Path",
    filterBraille: "Path",
    filterFeaturesLabel: "Accessibility Type",
    filterCategoriesLabel: "Category",
    shareBtn: "Share",
    addPlaceBtn: "For businesses",
    addPlaceTitle: "Add New Accessible Place",
    labelNameGe: "Name (Georgian)",
    labelNameEn: "Name (English)",
    labelAddressGe: "Address (Georgian)",
    labelAddressEn: "Address (English)",
    labelCategory: "Category",
    labelLocation: "Location (Coordinates)",
    btnGetLocation: "My Location",
    labelPhotoUrl: "Photo URL (Optional)",
    submitBtn: "Submit",
    cancelBtn: "Cancel",
    successMsg: "Thank you! Your submission has been received and will appear after verification.",
    siteDescription: "Inclusive Map was created to help people with disabilities easily find adapted, accessible spaces and find guides to assist them in reaching their destination.<br><br>Volunteers can also get involved: register as a guide, assist others, or mark new adapted places on the map.",
    accordionTitle: "What is Inclusive Map?"
  }
};

// Dynamic places array loaded from osm_places.json
let places = [];
