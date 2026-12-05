/* Fictional Milan community used by the prototype. With a real backend, this file goes away
   and the same shapes arrive from the API (see js/services/api.js). */
(function (EV) {
  'use strict';
  const { atDay, nextWeekday, DAY } = EV.util;
  const { photo } = EV.catalog;
  const C = EV.catalog;

  const SEED_VERSION = 5;
  const portrait = (g, n) => `https://randomuser.me/api/portraits/${g === 'f' ? 'women' : 'men'}/${n}.jpg`;

  /* ---------- Personality prompts ---------- */
  const PROMPTS = {
    u_giulia: [['A perfect Sunday in Milan', 'A 10am screening at Anteo, then lunch I don’t have to cook.'], ['Ask me about', 'The 1950s Italian film nobody has seen.']],
    u_marco: [['I’ll always say yes to', 'A fourth player at 9am on a Sunday.'], ['The plan I keep meaning to make', 'Cycling to Lake Como. One day.']],
    u_sara: [['A perfect Sunday in Milan', 'Vintage market on the Naviglio, then a long aperitivo.'], ['Ask me about', 'Why Bari focaccia is better. Prepare to lose.']],
    u_luca: [['I’ll always say yes to', 'Any train that ends near a mountain.'], ['Ask me about', 'My spreadsheet of every hike within 2 hours of Milan.']],
    u_chiara: [['A perfect Sunday in Milan', 'Coffee, a bookshop, a second coffee.'], ['Ask me about', 'The building in Brera everyone walks past.']],
    u_davide: [['I’ll always say yes to', 'A trattoria with no menu.'], ['The plan I keep meaning to make', 'A night market crawl in Paolo Sarpi.']],
    u_elena: [['Ask me about', 'Why some art makes people angry. I love that.'], ['A perfect Sunday in Milan', 'A museum at opening time, before the crowds.']],
    u_tommaso: [['I’ll always say yes to', 'One more set.'], ['Ask me about', 'The best record shops in Isola.']],
    u_francesca: [['A perfect Sunday in Milan', 'Rooftop at golden hour, phone in my pocket.'], ['I’ll always say yes to', 'A spontaneous train to the sea.']],
    u_matteo: [['The plan I keep meaning to make', 'Running the full Navigli loop at sunrise.'], ['I’ll always say yes to', 'Pastries after a long run.']],
    u_aisha: [['Ask me about', 'Board games that are better than Monopoly (all of them).'], ['A perfect Sunday in Milan', 'Pizza, a new game and a table of strangers.']],
    u_leo: [['Ask me about', 'The worst gig I ever mixed.'], ['I’ll always say yes to', 'A band I’ve never heard of.']],
    u_martina: [['A perfect Sunday in Milan', 'Yoga at 8, croissant at 9, done by 10.'], ['I’ll always say yes to', 'A walk instead of a drink.']],
    u_pietro: [['Ask me about', 'The chair I designed that nobody can sit on.'], ['The plan I keep meaning to make', 'Every gallery opening in Tortona in one night.']],
    u_nicolo: [['I’ll always say yes to', 'Cooking for eight instead of two.'], ['Ask me about', 'The dumplings in Via Paolo Sarpi, ranked.']],
    u_irene: [['A perfect Sunday in Milan', 'Sketching in the Duomo square before the tourists wake up.'], ['Ask me about', 'Why everyone can paint. Really.']],
    u_samuele: [['Ask me about', 'The bar with no sign.'], ['I’ll always say yes to', 'A dance floor after midnight.']],
    u_bea: [['I’ll always say yes to', 'A glass of something I’ve never tried.'], ['A perfect Sunday in Milan', 'A film, a walk along the canal, wine at dusk.']],
  };

  /* ---------- People ---------- */
  const USERS = [
    { id: 'u_giulia', name: 'Giulia', age: 26, gender: 'f', p: 44, area: 'Isola', modes: ['friendship'], interests: ['Cinema', 'Art', 'Coffee', 'Books', 'Vinyl'], bio: 'Film archivist by day. I keep a list of every cinema in Milan and I’m slowly ticking them off.', gallery: ['1440404653325-ab127d49abc1', '1481627834876-b7833e8f5570'], hosted: 9, joined: 14, verified: true },
    { id: 'u_marco', name: 'Marco', age: 28, gender: 'm', p: 32, area: 'Porta Romana', modes: ['friendship'], interests: ['Padel', 'Tennis', 'Aperitivo', 'Travel'], bio: 'Consultant, padel addict, terrible at saying no to a second spritz. Always looking for a fourth player.', gallery: ['1554068865-24cecd4e34b8', '1514362545857-3bc16c4c7d1b'], hosted: 21, joined: 8, verified: true },
    { id: 'u_sara', name: 'Sara', age: 24, gender: 'f', p: 68, area: 'Navigli', modes: ['friendship'], interests: ['Aperitivo', 'Live music', 'Fashion', 'Photography'], bio: 'Moved from Bari six months ago for a master’s at Bocconi. Building my Milan crew one aperitivo at a time.', gallery: ['1470337458703-46ad1756a187', '1501386761578-eac5c94b800a'], hosted: 6, joined: 11, verified: true },
    { id: 'u_luca', name: 'Luca', age: 29, gender: 'm', p: 75, area: 'Città Studi', modes: ['friendship'], interests: ['Travel', 'Hiking', 'Photography', 'Cycling'], bio: 'Engineer at Politecnico. Weekends belong to lakes and mountains — Milan is just where I sleep.', gallery: ['1501785888041-af3ef285b470', '1551632811-561732d1e306'], hosted: 12, joined: 5, verified: true },
    { id: 'u_chiara', name: 'Chiara', age: 27, gender: 'f', p: 12, area: 'Brera', modes: ['dating', 'friendship'], interests: ['Coffee', 'Books', 'Art', 'Design'], bio: 'Architect. I judge cities by their cafés and people by their book recommendations.', gallery: ['1501339847302-ac426a4a7cbb', '1518998053901-5348d3961a04'], hosted: 4, joined: 7, verified: true },
    { id: 'u_davide', name: 'Davide', age: 25, gender: 'm', p: 22, area: 'Isola', modes: ['dating', 'friendship'], interests: ['Food', 'Cooking', 'Wine', 'Padel'], bio: 'Junior chef in a place you’ve probably walked past. I’ll always know where to eat.', gallery: ['1414235077428-338989a2e8c0', '1513104890138-7c749659a591'], hosted: 3, joined: 9, verified: false },
    { id: 'u_elena', name: 'Elena', age: 30, gender: 'f', p: 90, area: 'Porta Venezia', modes: ['friendship', 'dating'], interests: ['Art', 'Museums', 'Cinema', 'Wine'], bio: 'Curator at a small contemporary gallery. Happy to explain the art, happier to hear what you think of it.', gallery: ['1531058020387-3be344556be6', '1544967082-d9d25d867d66'], hosted: 15, joined: 6, verified: true },
    { id: 'u_tommaso', name: 'Tommaso', age: 26, gender: 'm', p: 46, area: 'Isola', modes: ['friendship'], interests: ['Jazz', 'Live music', 'Vinyl', 'Coffee'], bio: 'Plays saxophone badly and listens to it professionally. Blue Note regular.', gallery: ['1415201364774-f6f0bb35f28f', '1470229722913-7c0e2dbbafd3'], hosted: 7, joined: 12, verified: false },
    { id: 'u_francesca', name: 'Francesca', age: 23, gender: 'f', p: 33, area: 'Porta Venezia', modes: ['dating', 'friendship'], interests: ['Aperitivo', 'Fashion', 'Techno', 'Travel'], bio: 'Fashion marketing student. Golden hour is my favourite time zone.', gallery: ['1510812431401-41d2bd2722f3', '1469854523086-cc02fe5d8800'], hosted: 2, joined: 10, verified: true },
    { id: 'u_matteo', name: 'Matteo', age: 27, gender: 'm', p: 11, area: 'Sempione', modes: ['friendship', 'dating'], interests: ['Running', 'Cycling', 'Travel', 'Coffee'], bio: 'Training for my first marathon. I run slower when the conversation is good.', gallery: ['1476480862126-209bfaa8edc8', '1485965120184-e220f721d03e'], hosted: 10, joined: 4, verified: true },
    { id: 'u_aisha', name: 'Aisha', age: 25, gender: 'f', p: 57, area: 'NoLo', modes: ['friendship'], interests: ['Board games', 'Food', 'Books', 'Cinema'], bio: 'UX designer. I own 41 board games and I will teach you any of them.', gallery: ['1513104890138-7c749659a591', '1481627834876-b7833e8f5570'], hosted: 8, joined: 13, verified: true },
    { id: 'u_leo', name: 'Leo', age: 24, gender: 'm', p: 64, area: 'NoLo', modes: ['dating', 'friendship'], interests: ['Live music', 'Vinyl', 'Techno', 'Photography'], bio: 'Sound engineer. Ask me about the worst gig I ever mixed.', gallery: ['1501386761578-eac5c94b800a', '1440404653325-ab127d49abc1'], hosted: 5, joined: 16, verified: false },
    { id: 'u_martina', name: 'Martina', age: 28, gender: 'f', p: 26, area: 'Sempione', modes: ['dating'], interests: ['Yoga', 'Running', 'Coffee', 'Books'], bio: 'Physio. Morning person, unapologetically. Best dates start before 10am.', gallery: ['1495474472287-4d71bcdd2085', '1551632811-561732d1e306'], hosted: 3, joined: 5, verified: true },
    { id: 'u_pietro', name: 'Pietro', age: 30, gender: 'm', p: 8, area: 'Tortona', modes: ['dating', 'friendship'], interests: ['Art', 'Design', 'Photography', 'Wine'], bio: 'Industrial designer in Tortona. I’ll find the one gallery that isn’t on any list.', gallery: ['1518998053901-5348d3961a04', '1510812431401-41d2bd2722f3'], hosted: 6, joined: 7, verified: true },
    { id: 'u_nicolo', name: 'Nicolò', age: 29, gender: 'm', p: 41, area: 'Paolo Sarpi', modes: ['friendship'], interests: ['Food', 'Cooking', 'Travel', 'Board games'], bio: 'Product manager who cooks too much for one person. So I started a supper club.', gallery: ['1504674900247-0877df9cc836', '1555939594-58d7cb561ad1'], hosted: 18, joined: 3, verified: true },
    { id: 'u_irene', name: 'Irene', age: 26, gender: 'f', p: 21, area: 'Tortona', modes: ['friendship'], interests: ['Art', 'Design', 'Coffee', 'Photography'], bio: 'Illustrator. I teach a beginners’ painting evening once a month and nobody has left without a canvas yet.', gallery: ['1536924940846-227afb31e2a5', '1518998053901-5348d3961a04'], hosted: 11, joined: 6, verified: true },
    { id: 'u_samuele', name: 'Samuele', age: 27, gender: 'm', p: 19, area: 'Porta Venezia', modes: ['dating', 'friendship'], interests: ['Techno', 'Live music', 'Aperitivo', 'Design'], bio: 'Architect by day, record digger by night. I know a bar with no sign on the door.', gallery: ['1543007630-9710e4a00a20', '1511795409834-ef04bbd61622'], hosted: 4, joined: 9, verified: true },
    { id: 'u_bea', name: 'Beatrice', age: 25, gender: 'f', p: 52, area: 'Navigli', modes: ['dating'], interests: ['Wine', 'Books', 'Cinema', 'Travel'], bio: 'Sommelier in training. Will judge the wine list, never the person.', gallery: ['1511795409834-ef04bbd61622', '1513581166391-887a96ddeafd'], hosted: 2, joined: 4, verified: true },
  ].map((u) => ({
    id: u.id, name: u.name, age: u.age, gender: u.gender, area: u.area, bio: u.bio,
    interests: u.interests, modes: u.modes, verified: u.verified,
    prompts: (PROMPTS[u.id] || []).map(([q, a]) => ({ q, a })),
    photo: portrait(u.gender, u.p),
    photos: u.gallery.map((id) => photo(id, 600)),
    prefs: { interestedIn: u.gender === 'f' ? 'men' : 'women', ageMin: 22, ageMax: 34 },
    stats: { hosted: u.hosted, joined: u.joined },
    seed: true,
  }));

  /* ---------- Invitations ---------- */
  function invites() {
    const I = (o) => ({ participants: [], mood: [], audience: 'everyone', createdAt: new Date(Date.now() - (o.postedHoursAgo || 6) * 36e5).toISOString(), seed: true, ...o });
    return [
      // Friendship
      I({ id: 'i_movie', mode: 'friendship', category: 'cinema', hostId: 'u_giulia', title: 'Movie night in Porta Romana', cover: photo('1489599849927-2ee91cede3ba'), area: 'Porta Romana', venue: 'Fondazione Prada cinema, Largo Isarco 2', startsAt: atDay(1, '21:00'), mood: ['Chill', 'Cultural'], maxParticipants: 3, participants: ['u_leo'], description: 'They’re screening a restored Wong Kar-wai classic in the original language. Drinks at the Bar Luce afterwards if we’re still talking.', postedHoursAgo: 3 }),
      I({ id: 'i_padel', mode: 'friendship', category: 'sports', hostId: 'u_marco', title: 'Sunday morning padel', cover: photo('1554068865-24cecd4e34b8'), area: 'Porta Romana', venue: 'Padel club, Via Ripamonti 88', startsAt: nextWeekday(0, '10:00'), mood: ['Sporty', 'Social'], maxParticipants: 3, participants: ['u_davide'], description: 'Intermediate level, friendly match. Court is booked for 90 minutes and we split it, about €10 each. Spare rackets if you need one.', postedHoursAgo: 20 }),
      I({ id: 'i_navigli', mode: 'friendship', category: 'aperitivo', hostId: 'u_sara', title: 'Aperitivo in Navigli', cover: photo('1514362545857-3bc16c4c7d1b'), area: 'Navigli', venue: 'Alzaia Naviglio Grande, by Vicolo dei Lavandai', startsAt: nextWeekday(5, '19:00', 0), mood: ['Social', 'Chill'], maxParticipants: 6, participants: ['u_aisha', 'u_francesca'], description: 'New in Milan? Same. Spritz by the canal before the weekend starts. No agenda, just good company.', postedHoursAgo: 9 }),
      I({ id: 'i_pac', mode: 'friendship', category: 'art', hostId: 'u_elena', title: 'Contemporary art exhibition at PAC', cover: photo('1531058020387-3be344556be6'), area: 'Porta Venezia', venue: 'PAC, Via Palestro 14', startsAt: nextWeekday(6, '11:00'), mood: ['Curious', 'Cultural'], maxParticipants: 3, participants: [], description: 'The new show is big installations and video. I work in the field, so I can give context, but I’m more curious what you see in it. Coffee in the Giardini after.', postedHoursAgo: 5 }),
      I({ id: 'i_como', mode: 'friendship', category: 'travel', hostId: 'u_luca', title: 'Weekend trip to Lake Como', cover: photo('1501785888041-af3ef285b470'), area: 'Lake Como', venue: 'Meet at Milano Cadorna, by the ticket machines', startsAt: nextWeekday(6, '08:30', 3), mood: ['Spontaneous', 'Social'], maxParticipants: 4, participants: ['u_pietro'], description: 'Train to Varenna, ferry to Bellagio, lunch by the water, back in Milan for dinner. Around €35 for trains and ferries. Bring comfortable shoes.', postedHoursAgo: 30 }),
      I({ id: 'i_run', mode: 'friendship', category: 'outdoor', hostId: 'u_matteo', title: 'Sunset run in Parco Sempione', cover: photo('1476480862126-209bfaa8edc8'), area: 'Sempione', venue: 'Arco della Pace, park side', startsAt: atDay(2, '18:30'), mood: ['Sporty'], maxParticipants: 5, participants: ['u_sara'], description: 'Easy 6 km at a chatting pace, two laps of the park. Stretching and a smoothie at the end.', postedHoursAgo: 2 }),
      I({ id: 'i_games', mode: 'friendship', category: 'dinner', hostId: 'u_aisha', title: 'Pizza and board games in NoLo', cover: photo('1513104890138-7c749659a591'), area: 'NoLo', venue: 'Pizzeria on Via Padova, then the games café next door', startsAt: atDay(4, '20:00'), mood: ['Social', 'Chill'], maxParticipants: 4, participants: ['u_tommaso'], description: 'Pizza first, then I’ll teach you Cascadia or Codenames, your pick. Total beginners very welcome.', postedHoursAgo: 12 }),
      I({ id: 'i_jazz', mode: 'friendship', category: 'concerts', hostId: 'u_tommaso', title: 'Jazz night at Blue Note', cover: photo('1415201364774-f6f0bb35f28f'), area: 'Isola', venue: 'Blue Note Milano, Via Borsieri 37', startsAt: atDay(3, '21:00'), mood: ['Late night', 'Cultural'], maxParticipants: 2, participants: [], description: 'A trio from Copenhagen I’ve been following for years. Tickets around €30. I’ll grab a table near the stage.', postedHoursAgo: 7 }),
      I({ id: 'i_supper', mode: 'friendship', category: 'dinner', hostId: 'u_nicolo', title: 'Supper club for newcomers in Paolo Sarpi', cover: photo('1466978913421-dad2ebd01d17'), area: 'Paolo Sarpi', venue: 'My flat on Via Bramante (address after confirming)', startsAt: nextWeekday(5, '20:00', 2), mood: ['Social', 'Curious'], maxParticipants: 6, participants: ['u_aisha', 'u_luca', 'u_irene'], description: 'Six courses, eight people, one long table. I cook, you bring a bottle and a story. Everyone is new to someone here. €15 for ingredients.', postedHoursAgo: 14 }),
      I({ id: 'i_duomo', mode: 'friendship', category: 'outdoor', hostId: 'u_irene', title: 'Sketching the Duomo at golden hour', cover: photo('1520440229-6469a149ac59'), area: 'Duomo', venue: 'Steps of the Galleria, Piazza del Duomo side', startsAt: atDay(2, '17:30'), mood: ['Chill', 'Curious'], maxParticipants: 4, participants: ['u_chiara'], description: 'Pencils and paper provided. No talent required, just an hour of drawing what’s in front of us and a coffee after.', postedHoursAgo: 4 }),
      I({ id: 'i_paint', mode: 'friendship', category: 'art', hostId: 'u_irene', title: 'Painting night for absolute beginners', cover: photo('1536924940846-227afb31e2a5'), area: 'Tortona', venue: 'Studio on Via Savona 20', startsAt: atDay(6, '19:30'), mood: ['Chill', 'Social'], maxParticipants: 5, participants: ['u_sara', 'u_pietro', 'u_aisha', 'u_francesca'], description: 'Acrylics, big canvases and a glass of wine. I’ll show you three tricks and then get out of the way. €20 covers materials.', postedHoursAgo: 22 }),
      I({ id: 'i_techno', mode: 'friendship', category: 'concerts', hostId: 'u_samuele', title: 'Electronic night at Magazzini Generali', cover: photo('1533174072545-7a4b6ad7a6c3'), area: 'Porta Romana', venue: 'Magazzini Generali, Via Pietrasanta 16', startsAt: nextWeekday(6, '23:00', 1), mood: ['Late night', 'Spontaneous'], maxParticipants: 4, participants: ['u_leo'], description: 'A Berlin DJ I’ve been following. We meet for a drink nearby at 23:00 and go in together. Tickets €18 online.', postedHoursAgo: 3 }),

      // Dating, verified-only and newer
      I({ id: 'i_speakeasy', mode: 'dating', category: 'aperitivo', hostId: 'u_samuele', title: 'Cocktails at a bar with no sign', cover: photo('1543007630-9710e4a00a20'), area: 'Porta Venezia', venue: 'Behind a door on Via Lazzaro Palazzi', startsAt: atDay(2, '21:00'), mood: ['Late night', 'Romantic'], maxParticipants: 1, audience: 'verified', description: 'One cocktail each, then we decide if it’s two. I’ll tell you how to find the door once we’re confirmed.', postedHoursAgo: 5 }),
      I({ id: 'i_canal', mode: 'dating', category: 'outdoor', hostId: 'u_bea', title: 'Canal walk and gelato at dusk', cover: photo('1513581166391-887a96ddeafd'), area: 'Navigli', venue: 'Darsena, by the tram stop', startsAt: atDay(3, '19:30'), mood: ['Chill', 'Romantic'], maxParticipants: 1, description: 'Slow walk along the Naviglio Grande while the lights come on, gelato in hand. Easy to stay longer, easy to say goodnight.', postedHoursAgo: 2 }),
      I({ id: 'i_wine', mode: 'dating', category: 'dinner', hostId: 'u_bea', title: 'Natural wine tasting for two', cover: photo('1511795409834-ef04bbd61622'), area: 'Brera', venue: 'Enoteca on Via Solferino', startsAt: nextWeekday(4, '20:00', 3), mood: ['Curious', 'Romantic'], maxParticipants: 1, audience: 'verified', description: 'Four glasses, small plates, and I promise not to lecture you about sulphites. Around €30 each.', postedHoursAgo: 19 }),

      // Dating (one-to-one)
      I({ id: 'i_brera', mode: 'dating', category: 'coffee', hostId: 'u_chiara', title: 'Coffee and conversation in Brera', cover: photo('1495474472287-4d71bcdd2085'), area: 'Brera', venue: 'Café on Via Fiori Chiari, near the Pinacoteca', startsAt: nextWeekday(6, '16:00'), mood: ['Chill', 'Curious'], maxParticipants: 1, description: 'A slow coffee, then a walk through the Orto Botanico if the conversation is good. I’ll bring a book recommendation; you bring yours.', postedHoursAgo: 4 }),
      I({ id: 'i_isola', mode: 'dating', category: 'dinner', hostId: 'u_davide', title: 'Dinner in Isola', cover: photo('1414235077428-338989a2e8c0'), area: 'Isola', venue: 'Trattoria on Via Borsieri', startsAt: atDay(4, '20:30'), mood: ['Romantic'], maxParticipants: 1, description: 'There’s a tiny trattoria here with the best cacio e pepe outside Rome. I’ll book a table for two.', postedHoursAgo: 10 }),
      I({ id: 'i_rooftop', mode: 'dating', category: 'aperitivo', hostId: 'u_francesca', title: 'Rooftop aperitivo at sunset', cover: photo('1470337458703-46ad1756a187'), area: 'Porta Venezia', venue: 'Rooftop bar off Corso Buenos Aires', startsAt: atDay(1, '19:00'), mood: ['Romantic', 'Social'], maxParticipants: 1, description: 'One drink while the sun goes down over the Duomo. If we like each other, a second one.', postedHoursAgo: 1 }),
      I({ id: 'i_tortona', mode: 'dating', category: 'art', hostId: 'u_pietro', title: 'Gallery hopping in Tortona', cover: photo('1518998053901-5348d3961a04'), area: 'Tortona', venue: 'Start at Mudec, Via Tortona 56', startsAt: nextWeekday(0, '15:00'), mood: ['Curious', 'Cultural'], maxParticipants: 1, audience: 'verified', description: 'Three small galleries in two hours, then a glass of wine to argue about which one was best.', postedHoursAgo: 15 }),
      I({ id: 'i_gig', mode: 'dating', category: 'concerts', hostId: 'u_leo', title: 'Indie gig at Santeria', cover: photo('1501386761578-eac5c94b800a'), area: 'Porta Romana', venue: 'Santeria Toscana 31', startsAt: atDay(5, '21:30'), mood: ['Late night', 'Spontaneous'], maxParticipants: 1, description: 'A band I mixed once is back in town. I have a spare ticket and strong opinions about the sound.', postedHoursAgo: 8 }),
      I({ id: 'i_walk', mode: 'dating', category: 'outdoor', hostId: 'u_martina', title: 'Morning walk and croissant in Sempione', cover: photo('1501339847302-ac426a4a7cbb'), area: 'Sempione', venue: 'Pasticceria by Castello Sforzesco', startsAt: atDay(2, '09:00'), mood: ['Chill'], maxParticipants: 1, description: 'Croissant to go, then a slow loop around the park before work. Low stakes, high quality pastry.', postedHoursAgo: 6 }),
      I({ id: 'i_anteo', mode: 'dating', category: 'cinema', hostId: 'u_elena', title: 'Movie date at Anteo', cover: photo('1517604931442-7e0c8ed2963c'), area: 'Isola', venue: 'Anteo Palazzo del Cinema, Piazza XXV Aprile 8', startsAt: atDay(3, '20:45'), mood: ['Romantic', 'Cultural'], maxParticipants: 1, description: 'Something in the original language, then a walk to Corso Como to decide if we liked it.', postedHoursAgo: 11 }),
      I({ id: 'i_lakedate', mode: 'dating', category: 'travel', hostId: 'u_matteo', title: 'Day trip to Lake Como', cover: photo('1501785888041-af3ef285b470'), area: 'Lake Como', venue: 'Meet at Milano Centrale, platform board', startsAt: nextWeekday(0, '09:30', 6), mood: ['Spontaneous', 'Romantic'], maxParticipants: 1, description: 'Early train to Como, funicular up to Brunate for the view, long lunch by the lake. Back by sunset.', postedHoursAgo: 26 }),
    ];
  }

  /* ---------- Plans seeded for the signed-in demo user so My Plans is never empty ---------- */
  function demoPlansFor(state, meId, avoidId) {
    const now = Date.now();
    const iso = (msAgo) => new Date(now - msAgo).toISOString();

    // 1. Something they host, with two requests waiting.
    const hostedId = 'i_vinyl_' + meId.slice(-4);
    state.invites.unshift({
      id: hostedId, mode: 'friendship', category: 'coffee', hostId: meId,
      title: 'Vinyl and coffee in Isola', cover: photo('1509042239860-f550ce710b93'),
      area: 'Isola', venue: 'Record shop café, Via Thaon di Revel 21', startsAt: atDay(3, '17:00'),
      mood: ['Chill', 'Curious'], maxParticipants: 3, participants: [], audience: 'everyone',
      description: 'An hour digging through the crates, then coffee to play each other one record we love.',
      createdAt: iso(5 * 36e5), seed: true,
    });
    state.requests.push(
      { id: 'r_demo_leo', inviteId: hostedId, userId: 'u_leo', note: 'I have a pile of Italian 70s records I never get to talk about. Count me in?', status: 'pending', createdAt: iso(50 * 6e4), seed: true },
      { id: 'r_demo_giulia', inviteId: hostedId, userId: 'u_giulia', note: 'Not an expert at all, I just love the sound. Is that okay?', status: 'pending', createdAt: iso(20 * 6e4), seed: true },
    );

    // 2. A confirmed upcoming plan they joined, with the chat already open.
    //    Never the plan they were asking to join when they signed up (that one goes through the real request flow).
    const pickId = avoidId === 'i_padel' ? 'i_run' : 'i_padel';
    const joined = state.invites.find((i) => i.id === pickId);
    if (joined && !joined.participants.includes(meId)) {
      const host = state.users[joined.hostId]; const other = joined.participants[0];
      joined.participants.push(meId);
      state.requests.push({ id: 'r_demo_joined', inviteId: pickId, userId: meId, note: 'Count me in, sounds like a great way to start the week.', status: 'approved', createdAt: iso(26 * 36e5), seed: true });
      state.messages.push(
        { id: 'm_p1', inviteId: pickId, from: 'system', text: `${host.name} confirmed you. The chat is open until 3 days after the plan.`, at: iso(25 * 36e5), seed: true },
        { id: 'm_p2', inviteId: pickId, from: host.id, text: pickId === 'i_padel' ? 'Welcome! Court 3, we meet at reception 10 minutes early.' : 'Welcome! We meet right under the arch, I’ll wear something orange.', at: iso(25 * 36e5 - 6e5), seed: true },
      );
      if (other) state.messages.push({ id: 'm_p3', inviteId: pickId, from: other, text: pickId === 'i_padel' ? 'I’ll bring a new tube of balls 🎾' : 'Smoothies on me after 🍓', at: iso(3 * 36e5), seed: true });
    }

    // 3. A past experience waiting for a check-in.
    state.invites.push({
      id: 'i_past_' + meId.slice(-4), mode: 'friendship', category: 'aperitivo', hostId: 'u_sara',
      title: 'Aperitivo in Isola', cover: photo('1510812431401-41d2bd2722f3'),
      area: 'Isola', venue: 'Piazzale Archinto', startsAt: new Date(now - 4 * DAY).toISOString(),
      mood: ['Social'], maxParticipants: 4, participants: [meId, 'u_francesca'], audience: 'everyone',
      description: 'Wine and focaccia in the square.', createdAt: new Date(now - 7 * DAY).toISOString(), seed: true,
    });
  }

  function initialState() {
    const users = {};
    USERS.forEach((u) => { users[u.id] = JSON.parse(JSON.stringify(u)); });
    return {
      version: SEED_VERSION,
      seededAt: Date.now(),
      mode: 'friendship',
      meId: null,
      users,
      invites: invites(),
      requests: [],
      messages: [],
      notifications: [],
      chatRead: {},
      checkins: {},
      blocked: [],
    };
  }

  /* DEV ONLY (?data=worst on localhost): realistic worst-case values, to see what breaks. Never persisted. */
  function worstState() {
    const s = initialState();
    const u = s.users;
    Object.assign(u.u_giulia, { name: 'Aleksandra Wiśniewska-Kowalczyk', photo: '', photos: [], bio: 'Film archivist, part-time projectionist at a cinema that only opens on Thursdays, collector of Italian film posters from the sixties and seventies, and very serious about subtitles.', interests: C.INTERESTS.slice(0, 14) });
    Object.assign(u.u_marco, { name: 'Jo', age: 99, verified: false, prompts: [] });
    Object.assign(u.u_chiara, { name: 'Maria Bartholomew-Fitzgerald', photo: 'https://example.invalid/missing.jpg' });
    const inv = (id) => s.invites.find((i) => i.id === id);
    Object.assign(inv('i_movie'), { title: 'A restored Wong Kar-wai double feature in the original Cantonese, with drinks at Bar Luce afterwards 🎬🍸', area: 'Porta Romana' });
    Object.assign(inv('i_padel'), { maxParticipants: 12, participants: ['u_davide', 'u_sara', 'u_luca', 'u_aisha', 'u_leo', 'u_tommaso', 'u_matteo', 'u_irene', 'u_nicolo', 'u_pietro', 'u_samuele'] });
    Object.assign(inv('i_navigli'), { cover: '', venue: 'Alzaia Naviglio Grande 4, second courtyard on the left after the vintage shop, ring “Bottega”', description: '' });
    Object.assign(inv('i_pac'), { mood: ['Curious', 'Cultural', 'Spontaneous'], area: 'Città Studi', maxParticipants: 1 });
    Object.assign(inv('i_jazz'), { participants: ['u_aisha', 'u_leo'] }); // full
    Object.assign(inv('i_brera'), { title: 'Coffee', description: 'x' });
    s.version = 'worst';
    return s;
  }

  EV.seed = { SEED_VERSION, initialState, demoPlansFor, worstState };
})(window.EV = window.EV || {});
