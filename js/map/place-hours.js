    // Helper to calculate and return place opening hours configuration
    function getPlaceOpeningHours(place) {
      if (place.openingHoursSchedule) {
        return { schedule: place.openingHoursSchedule, textGE: place.hoursTextGE || 'სამუშაო საათები', textEN: place.hoursTextEN || 'Opening hours' };
      }
      if (place.openingHoursUnknown) {
        return { schedule: {}, textGE: 'სამუშაო საათები უცნობია', textEN: 'Opening hours unknown', unknown: true };
      }
      const cat = place.category;
      const title = (place.titleGE || '').toLowerCase();
      
      // 24/7 pharmacies
      if (cat === 'pharmacy' && (title.includes('პსპ') || title.includes('ავერსი') || title.includes('ჯიპისი') || title.includes('psp') || title.includes('aversi') || title.includes('gpc'))) {
        return {
          textGE: "24/7 (ყოველდღე)",
          textEN: "24/7 (Every day)",
          schedule: { 0: [0, 24], 1: [0, 24], 2: [0, 24], 3: [0, 24], 4: [0, 24], 5: [0, 24], 6: [0, 24] }
        };
      }
      
      if (cat === 'pharmacy') {
        return {
          textGE: "09:00 - 22:00 (ყოველდღე)",
          textEN: "09:00 - 22:00 (Every day)",
          schedule: { 0: [9, 22], 1: [9, 22], 2: [9, 22], 3: [9, 22], 4: [9, 22], 5: [9, 22], 6: [9, 22] }
        };
      }
      
      if (cat === 'cafe' || cat === 'restaurant') {
        return {
          textGE: "10:00 - 23:00 (ყოველდღე)",
          textEN: "10:00 - 23:00 (Every day)",
          schedule: { 0: [10, 23], 1: [10, 23], 2: [10, 23], 3: [10, 23], 4: [10, 23], 5: [10, 23], 6: [10, 23] }
        };
      }
      
      if (cat === 'bank') {
        return {
          textGE: "10:00 - 18:00 (ორშ-პარ), 10:00 - 14:00 (შაბ)",
          textEN: "10:00 - 18:00 (Mon-Fri), 10:00 - 14:00 (Sat)",
          schedule: { 1: [10, 18], 2: [10, 18], 3: [10, 18], 4: [10, 18], 5: [10, 18], 6: [10, 14] }
        };
      }
      
      if (cat === 'park') {
        return {
          textGE: "24/7 (ყოველდღე)",
          textEN: "24/7 (Every day)",
          schedule: { 0: [0, 24], 1: [0, 24], 2: [0, 24], 3: [0, 24], 4: [0, 24], 5: [0, 24], 6: [0, 24] }
        };
      }
      
      if (cat === 'museum') {
        return {
          textGE: "10:00 - 18:00 (სამ-კვირა)",
          textEN: "10:00 - 18:00 (Tue-Sun, Mon closed)",
          schedule: { 0: [10, 18], 2: [10, 18], 3: [10, 18], 4: [10, 18], 5: [10, 18], 6: [10, 18] }
        };
      }
      if (cat === 'shop' || cat === 'supermarket' || cat === 'mall') {
        return {
          textGE: "09:30 - 22:00 (ყოველდღე)",
          textEN: "09:30 - 22:00 (Every day)",
          schedule: { 0: [9.5, 22], 1: [9.5, 22], 2: [9.5, 22], 3: [9.5, 22], 4: [9.5, 22], 5: [9.5, 22], 6: [9.5, 22] }
        };
      }
      if (cat === 'school' || cat === 'university' || cat === 'education') {
        return {
          textGE: "09:00 - 19:00 (ორშ-შაბ)",
          textEN: "09:00 - 19:00 (Mon-Sat)",
          schedule: { 1: [9, 19], 2: [9, 19], 3: [9, 19], 4: [9, 19], 5: [9, 19], 6: [9, 19] }
        };
      }
      if (cat === 'clinic' || cat === 'hospital') {
        return {
          textGE: "24/7 (სასწრაფო მიღება)",
          textEN: "24/7 (Emergency Service)",
          schedule: { 0: [0, 24], 1: [0, 24], 2: [0, 24], 3: [0, 24], 4: [0, 24], 5: [0, 24], 6: [0, 24] }
        };
      }
      if (cat === 'theatre' || cat === 'cinema' || cat === 'entertainment') {
        return {
          textGE: "11:00 - 23:00 (ყოველდღე)",
          textEN: "11:00 - 23:00 (Every day)",
          schedule: { 0: [11, 23], 1: [11, 23], 2: [11, 23], 3: [11, 23], 4: [11, 23], 5: [11, 23], 6: [11, 23] }
        };
      }
      if (cat === 'transport' || cat === 'subway' || cat === 'train_station') {
        return {
          textGE: "06:00 - 00:00 (ყოველდღე)",
          textEN: "06:00 - 00:00 (Every day)",
          schedule: { 0: [6, 24], 1: [6, 24], 2: [6, 24], 3: [6, 24], 4: [6, 24], 5: [6, 24], 6: [6, 24] }
        };
      }
      return {
        textGE: "09:00 - 18:00 (ორშ-პარ)",
        textEN: "09:00 - 18:00 (Mon-Fri)",
        schedule: { 1: [9, 18], 2: [9, 18], 3: [9, 18], 4: [9, 18], 5: [9, 18] }
      };
    }

    // Helper to evaluate if place is currently open
    function checkIfOpen(place) {
      const now = new Date();
      const day = now.getDay();
      const hour = now.getHours() + now.getMinutes() / 60;
      
      const hoursInfo = getPlaceOpeningHours(place);
      if (hoursInfo.unknown) return { open: null, text: hoursInfo[currentLanguage === 'ge' ? 'textGE' : 'textEN'] };
      const hoursToday = hoursInfo.schedule[day];
      
      const previousHours = hoursInfo.schedule[(day + 6) % 7];
      const isOpen = Boolean((hoursToday && hour >= hoursToday[0] && hour < hoursToday[1]) ||
        (previousHours && previousHours[1] > 24 && hour < previousHours[1] - 24));
      return {
        open: isOpen,
        text: hoursInfo[currentLanguage === 'ge' ? 'textGE' : 'textEN']
      };
    }

