/* Static product vocabulary: modes, categories, moods, areas, interests and stock cover photos. */
(function (EV) {
  'use strict';

  const photo = (id, w = 900) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;

  const MODES = {
    friendship: {
      id: 'friendship',
      label: 'Friendship',
      headline: 'Make plans with people you haven’t met yet.',
      sub: 'Small groups around Milan, from Sunday padel to Lake Como. Ask to join, get confirmed, then chat.',
    },
    dating: {
      id: 'dating',
      label: 'Dating',
      headline: 'Skip the small talk. Pick the date.',
      sub: 'One-to-one dates with a time and a place. The chat opens once you’re both in.',
    },
  };

  /* Each category has stock covers used as defaults in Create and as fallbacks. */
  const CATEGORIES = [
    { id: 'cinema', label: 'Cinema', covers: ['1489599849927-2ee91cede3ba', '1517604931442-7e0c8ed2963c', '1440404653325-ab127d49abc1'] },
    { id: 'coffee', label: 'Coffee', covers: ['1495474472287-4d71bcdd2085', '1501339847302-ac426a4a7cbb', '1509042239860-f550ce710b93'] },
    { id: 'dinner', label: 'Dinner', covers: ['1414235077428-338989a2e8c0', '1517248135467-4c7edcad34c4', '1513104890138-7c749659a591'] },
    { id: 'aperitivo', label: 'Aperitivo', covers: ['1514362545857-3bc16c4c7d1b', '1470337458703-46ad1756a187', '1510812431401-41d2bd2722f3'] },
    { id: 'sports', label: 'Sports', covers: ['1554068865-24cecd4e34b8', '1461896836934-ffe607ba8211', '1476480862126-209bfaa8edc8'] },
    { id: 'concerts', label: 'Concerts', covers: ['1501386761578-eac5c94b800a', '1470229722913-7c0e2dbbafd3', '1415201364774-f6f0bb35f28f'] },
    { id: 'art', label: 'Art & museums', covers: ['1531058020387-3be344556be6', '1518998053901-5348d3961a04', '1544967082-d9d25d867d66'] },
    { id: 'travel', label: 'Travel', covers: ['1501785888041-af3ef285b470', '1469854523086-cc02fe5d8800', '1500530855697-b586d89ba3ee'] },
    { id: 'outdoor', label: 'Outdoor', covers: ['1551632811-561732d1e306', '1476480862126-209bfaa8edc8', '1485965120184-e220f721d03e'] },
  ];

  const MOODS = ['Chill', 'Social', 'Curious', 'Sporty', 'Cultural', 'Romantic', 'Spontaneous', 'Late night'];

  const AREAS = ['Brera', 'Navigli', 'Porta Romana', 'Isola', 'NoLo', 'Porta Venezia', 'Tortona', 'CityLife', 'Città Studi', 'Sempione', 'Duomo', 'Paolo Sarpi', 'Lake Como'];

  const INTERESTS = ['Cinema', 'Coffee', 'Food', 'Aperitivo', 'Wine', 'Cooking', 'Padel', 'Tennis', 'Running', 'Yoga', 'Cycling', 'Hiking', 'Live music', 'Jazz', 'Techno', 'Art', 'Museums', 'Photography', 'Design', 'Fashion', 'Books', 'Travel', 'Board games', 'Vinyl'];

  /* Which activities each interest points to. Drives "Picked for you". */
  const INTEREST_CATS = {
    Cinema: ['cinema'], Coffee: ['coffee'], Food: ['dinner'], Aperitivo: ['aperitivo'], Wine: ['aperitivo', 'dinner'], Cooking: ['dinner'],
    Padel: ['sports'], Tennis: ['sports'], Running: ['outdoor', 'sports'], Yoga: ['outdoor'], Cycling: ['outdoor'], Hiking: ['outdoor', 'travel'],
    'Live music': ['concerts'], Jazz: ['concerts'], Techno: ['concerts'], Art: ['art'], Museums: ['art'], Photography: ['art', 'outdoor'],
    Design: ['art'], Fashion: ['aperitivo'], Books: ['coffee'], Travel: ['travel'], 'Board games': ['dinner'], Vinyl: ['concerts', 'coffee'],
  };

  /* Profile prompts: a little personality beyond the bio. */
  const PROMPTS = ['A perfect Sunday in Milan', 'I’ll always say yes to', 'Ask me about', 'The plan I keep meaning to make'];

  /* Title ideas offered in Create, per activity. */
  const TITLE_IDEAS = {
    cinema: ['Movie night in Porta Romana', 'Original-language film at Anteo', 'Cult classic and a drink after'],
    coffee: ['Coffee and conversation in Brera', 'Slow Sunday brunch', 'Espresso and a bookshop'],
    dinner: ['Dinner in Isola', 'Supper club for newcomers', 'Pizza and board games'],
    aperitivo: ['Aperitivo in Navigli', 'Rooftop spritz at sunset', 'Natural wine and focaccia'],
    sports: ['Sunday morning padel', 'Tennis doubles, all levels', 'Five-a-side football'],
    concerts: ['Live jazz at Blue Note', 'Indie gig at Santeria', 'Techno night, early start'],
    art: ['Contemporary art at PAC', 'Gallery hopping in Tortona', 'Sketching at the Duomo'],
    travel: ['Day trip to Lake Como', 'Train to Bergamo Alta', 'Weekend in the hills'],
    outdoor: ['Sunset run in Parco Sempione', 'Morning walk and croissant', 'Bike ride along the Martesana'],
  };

  const categoryById = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[0];
  const coverFor = (categoryId, i = 0) => photo(categoryById(categoryId).covers[i % 3]);

  EV.catalog = { photo, MODES, CATEGORIES, MOODS, AREAS, INTERESTS, INTEREST_CATS, PROMPTS, TITLE_IDEAS, categoryById, coverFor };
})(window.EV = window.EV || {});
