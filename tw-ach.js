// Medaļas (sasniegumi) visām lapām. Glabājas ach/{uid}/{id} = laiks (publiski redzams).
// Medaļas pieder kopējam profilam; tās piešķir sākumlapa (draugi, dienas) un spēles. Apskatāmas sākumlapā.
// Nosacījumi tiek pārbaudīti no ctx (skaitļi; trūkstošs = 0). Profils: friends, invites, invited, nick, notify, streak, days.
// Graffiti: painted, level, city (lielākā), colors, cars [], master, perfect, bonus, box, legend, escape, esc5, hide, eat, metro, earned, rich, night, items, busted.
// g = grupa (GROUPS): jaunai spēlei pievieno savu grupu un medaļas ar g: '<spēle>'.
// Ar 50 medaļām vārds sarkani spīd, ar 100 – zili (TW.nameHTML / spēles vārda zīme).
(function(){
  const A = window.TWA = { owned: null, uid: null };
  A.GROUPS = [{ g: 'profils', t: '👤 Profils un draugi' }, { g: 'grafiti', t: '🎨 Graffiti RPG' }, { g: 'ap', t: '🚑 Ātrā palīdzība' }, { g: 'skola', t: '🏫 Skola' }, { g: 'rampa', t: '🛫 Mega rampa' }, { g: 'ripo', t: '🔮 Ripo!' }, { g: 'lido', t: '🐥 Lido' }, { g: 'pasaule', t: '🌍 Tailerija' }];
  const L = A.LIST = [];
  const add = (g, id, i, t, te, d, de, ok) => L.push({ g, id, i, t, te, d, de, ok });
  // Pakāpju medaļas: rows = [[skaits, ikona, nosaukums, nosaukums EN, id?]]
  const tiers = (g, key, pre, rows, d, de) => rows.forEach(([n, i, t, te, id]) => add(g, id || pre + n, i, t, te, d(n), de(n), c => (c[key] || 0) >= n));

  // ---- Profils un draugi ----
  add('profils', 'hello', '🎮', 'Sveiks!', 'Hello!', 'Izveidoji profilu', 'Created a profile', c => true);
  add('profils', 'invited', '🎁', 'Atnāci ar draugu', 'Came with a friend', 'Pievienojies ar drauga saiti', 'Joined with a friend\'s link', c => !!c.invited);
  add('profils', 'nick', '✏️', 'Mana iesauka', 'My nickname', 'Izdomāji sev iesauku', 'Picked a nickname', c => !!c.nick);
  add('profils', 'notify', '🔔', 'Pirmais uzzinās', 'First to know', 'Ieslēdzi paziņojumus', 'Turned on notifications', c => !!c.notify);
  add('profils', 'idea', '💡', 'Ideju ģēnijs', 'Idea genius', 'Nosūtīji ideju jaunai spēlei', 'Sent a game idea', c => !!c.idea);
  tiers('profils', 'friends', 'friend', [[1, '🤝', 'Pirmais draugs', 'First friend'], [5, '👫', '5 draugi', '5 friends'], [10, '🎉', '10 draugi', '10 friends'], [25, '🌍', '25 draugi', '25 friends'], [50, '🌐', '50 draugi', '50 friends']],
    n => n === 1 ? 'Tev ir draugs Tailers World' : `Tev ir ${n} draugi`, n => `You have ${n} friend${n > 1 ? 's' : ''}`);
  tiers('profils', 'invites', 'inv', [[1, '💌', 'Uzaicināji draugu', 'Invited a friend'], [3, '🎖️', 'Draugu bars', 'Friend squad'], [10, '🏆', 'Zvaigzne', 'Superstar'], [25, '🌠', 'Superzvaigzne', 'Megastar'], [50, '🚀', 'Kosmiskā zvaigzne', 'Cosmic star']],
    n => `${n} ${n === 1 ? 'draugs pievienojās' : 'draugi pievienojās'} ar tavu saiti`, n => `${n} friend${n > 1 ? 's' : ''} joined with your link`);
  tiers('profils', 'streak', 'row', [[3, '🌱', '3 dienas pēc kārtas', '3 days in a row'], [7, '🌿', 'Nedēļa pēc kārtas', 'A week in a row'], [10, '🔥', '10 dienas pēc kārtas', '10 days in a row'], [30, '💪', 'Mēnesis pēc kārtas', 'A month in a row'], [50, '⚡', '50 dienas pēc kārtas', '50 days in a row'], [100, '💎', '100 dienas pēc kārtas', '100 days in a row']],
    n => `Ielogojies ${n} dienas pēc kārtas`, n => `Logged in ${n} days in a row`);
  tiers('profils', 'days', 'days', [[10, '🎈', '10 dienas', '10 days'], [50, '🎯', '50 dienas', '50 days'], [100, '🏵️', '100 dienas', '100 days'], [200, '🎗️', '200 dienas', '200 days'], [365, '🎂', 'Vesels gads', 'A whole year']],
    n => `Spēlēji kopā ${n} dažādās dienās`, n => `Played on ${n} different days`);

  // ---- Ātrā palīdzība (ctx: apCalls, apSaved, apCpr, apPerfect, apLevel) ----
  tiers('ap', 'apCalls', 'apc', [[1, '🚑', 'Pirmais izsaukums', 'First call'], [10, '🩺', '10 izsaukumi', '10 calls'], [50, '🏥', '50 izsaukumi', '50 calls'], [100, '🦸', 'Glābējs', 'Rescuer'], [250, '🚁', 'Leģendārais glābējs', 'Legendary rescuer']],
    n => n === 1 ? 'Pabeidzi pirmo izsaukumu' : `Pabeidzi ${n} izsaukumus`, n => `Completed ${n} call${n > 1 ? 's' : ''}`);
  tiers('ap', 'apSaved', 'aps', [[10, '💚', '10 izglābti', '10 helped'], [50, '💖', '50 izglābti', '50 helped'], [100, '❤️‍🔥', '100 izglābti', '100 helped']],
    n => `${n} izsaukumi ar 60%+ rezultātu`, n => `${n} calls with 60%+ score`);
  tiers('ap', 'apCpr', 'apcpr', [[1, '❤️', 'Sirds glābējs', 'Heart saver'], [10, '⚡', '10 atdzīvināti', '10 revived']],
    n => n === 1 ? 'Veici sirds masāžu un defibrilāciju' : `Atdzīvināji ${n} pacientus`, n => n === 1 ? 'Did CPR and defibrillation' : `Revived ${n} patients`);
  tiers('ap', 'apPerfect', 'apper', [[1, '💯', 'Bez kļūdām', 'Flawless'], [10, '🎖️', '10 izcili izsaukumi', '10 flawless calls']],
    n => n === 1 ? 'Izsaukums ar 95%+ rezultātu' : `${n} izsaukumi ar 95%+`, n => `${n} call${n > 1 ? 's' : ''} with 95%+`);
  tiers('ap', 'apLevel', 'aplv', [[5, '🩹', 'Mediķis', 'Medic'], [10, '🏅', 'Pieredzējis mediķis', 'Senior medic'], [20, '👑', 'Brigādes vadītājs', 'Crew chief']],
    n => `Sasniedzi ${n}. līmeni ātrajā palīdzībā`, n => `Reached level ${n} in the ambulance game`);

  // ---- Skola (ctx: skLessons, skPerfect, skCaught, skCorrect, skLevel, skWc, skDays, skGrade, skCoffee, skDeco) ----
  tiers('skola', 'skLessons', 'skl', [[1, '🏫', 'Pirmā stunda', 'First lesson'], [10, '📚', '10 stundas', '10 lessons'], [50, '🎓', '50 stundas', '50 lessons'], [100, '🍎', 'Gada skolotājs', 'Teacher of the year']],
    n => n === 1 ? 'Novadīji pirmo stundu' : `Novadīji ${n} stundas`, n => `Taught ${n} lesson${n > 1 ? 's' : ''}`);
  tiers('skola', 'skPerfect', 'skp', [[1, '💯', 'Visi pareizi', 'All correct'], [10, '🌟', '10 izcilas stundas', '10 perfect lessons']],
    n => n === 1 ? 'Stunda bez nevienas kļūdas' : `${n} stundas bez kļūdām`, n => `${n} lesson${n > 1 ? 's' : ''} without mistakes`);
  tiers('skola', 'skCaught', 'skc', [[5, '👀', 'Ērgļa acs', 'Eagle eye'], [25, '🕵️', 'Draiskuļu ķērājs', 'Prankster catcher'], [100, '🦉', 'Neviens neizslīd', 'Nobody slips by']],
    n => `Pieķēri ${n} draiskuļus`, n => `Caught ${n} pranksters`);
  tiers('skola', 'skCorrect', 'skr', [[100, '✏️', '100 pareizas atbildes', '100 right answers'], [500, '📖', '500 pareizas atbildes', '500 right answers']],
    n => `Kopā ${n} pareizas atbildes stundās`, n => `${n} right answers in lessons`);
  tiers('skola', 'skWc', 'skwc', [[5, '🚽', 'Godīgs tiesnesis', 'Fair judge'], [25, '🔍', 'Šmaucēju atmaskotājs', 'Fibber finder'], [100, '⚖️', 'Taisnīgais skolotājs', 'Just teacher']],
    n => `${n} pareizi lēmumi par tualeti`, n => `${n} right bathroom calls`);
  tiers('skola', 'skDays', 'skd', [[1, '🏠', 'Pirmā skolas diena', 'First school day'], [10, '📅', '10 skolas dienas', '10 school days'], [50, '🗓️', '50 skolas dienas', '50 school days']],
    n => n === 1 ? 'Novadīji visu skolas dienu (4 stundas)' : `Novadīji ${n} pilnas skolas dienas`, n => `Taught ${n} full school day${n > 1 ? 's' : ''}`);
  tiers('skola', 'skGrade', 'skg', [[3, '🧮', '3. klase', 'Grade 3'], [6, '🔬', '6. klase', 'Grade 6'], [9, '🧠', '9. klase', 'Grade 9']],
    n => `Jautājumi aizgāja līdz ${n}. klasei`, n => `Questions reached grade ${n}`);
  tiers('skola', 'skCoffee', 'skcf', [[10, '☕', 'Kafijas cienītājs', 'Coffee fan'], [50, '🫖', 'Skolotāju istabas leģenda', 'Staff room legend']],
    n => `Izdzēri ${n} kafijas krūzes`, n => `Drank ${n} cups of coffee`);
  tiers('skola', 'skDeco', 'skdc', [[3, '🪴', 'Mājīga klase', 'Cozy classroom'], [9, '🏆', 'Skaistākā klase', 'Best classroom']],
    n => n === 3 ? 'Klasē 3 rotājumi vai tāfeles' : 'Visi rotājumi un visas tāfeles', n => `${n} classroom items`);
  tiers('skola', 'skLevel', 'sklv', [[5, '📏', 'Skolotājs', 'Teacher'], [10, '🧑‍🏫', 'Vecākais skolotājs', 'Senior teacher'], [20, '🏛️', 'Direktors', 'Principal']],
    n => `Sasniedzi ${n}. līmeni skolā`, n => `Reached level ${n} in the school game`);

  // ---- Ripo! (ctx: roLv – izieti līmeņi, roSt – zvaigznes, roGo – laika zvaigznes, roCo – monētas) ----
  tiers('ripo', 'roLv', 'rol', [[1, '🔮', 'Pirmā ripošana', 'First roll'], [8, '🌿', '8 līmeņi', '8 levels'], [16, '🧊', '16 līmeņi', '16 levels'], [32, '🌌', 'Līdz zvaigznēm', 'To the stars']],
    n => n === 1 ? 'Aizripo līdz finišam' : `Izej ${n} līmeņus spēlē Ripo!`, n => `Finish ${n} level${n > 1 ? 's' : ''} in Ripo!`);
  tiers('ripo', 'roSt', 'ros', [[24, '⭐', '24 zvaigznes', '24 stars'], [60, '🌟', '60 zvaigznes', '60 stars'], [96, '👑', 'Visas zvaigznes', 'Every star']],
    n => `Savāc ${n} zvaigznes spēlē Ripo!`, n => `Collect ${n} stars in Ripo!`);
  tiers('ripo', 'roGo', 'rog', [[10, '💨', 'Ātrā bumba', 'Fast ball'], [32, '🏆', 'Visātrākā bumba', 'Fastest ball']],
    n => `Saņem ${n} laika zvaigznes`, n => `Earn ${n} time stars`);

  // ---- Lido (ctx: plGa – tālākais logs, plCo – monētas, plRu – lidojumi) ----
  tiers('lido', 'plGa', 'plg', [[10, '🐥', 'Pirmie spārni', 'First wings'], [50, '🍬', 'Saldais lidojums', 'Sweet flight'], [100, '💯', 'Simts logu', 'A hundred windows'], [250, '🏰', 'Līdz mākoņu pilij', 'Up to the cloud castle'], [500, '🌙', 'Nakts lidotājs', 'Night flyer'], [999, '👑', 'Visi 999 logi', 'All 999 windows']],
    n => `Tiec līdz ${n}. logam`, n => `Reach window ${n}`);
  tiers('lido', 'plCo', 'plc', [[100, '💰', '100 monētas gaisā', '100 coins in the air'], [500, '💎', '500 monētas gaisā', '500 coins in the air']],
    n => `Savāc ${n} monētas spēlē Lido`, n => `Collect ${n} coins in Lido`);
  tiers('lido', 'plRu', 'plr', [[25, '🪶', '25 lidojumi', '25 flights'], [100, '🦉', '100 lidojumi', '100 flights']],
    n => `Palido ${n} reizes spēlē Lido`, n => `Fly ${n} times in Lido`);

  // ---- Mega rampa (ctx: rpFlights, rpPlane, rpLandP, rpScoot, rpLandS, rpFlip, rpCar, rpRoof, rpCrash, rpBird, rpLevel; attālumi metros) ----
  tiers('rampa', 'rpFlights', 'rpf', [[1, '🛫', 'Pirmais lēciens', 'First jump'], [25, '🎢', '25 lēcieni', '25 jumps'], [100, '🏗️', '100 lēcieni', '100 jumps']],
    n => n === 1 ? 'Nobrauci no mega rampas' : `Nobrauci no rampas ${n} reizes`, n => `Went off the mega ramp ${n} time${n > 1 ? 's' : ''}`);
  tiers('rampa', 'rpPlane', 'rpp', [[100, '✈️', 'Lidmašīna 100 m', 'Plane 100 m'], [500, '🛩️', 'Lidmašīna 500 m', 'Plane 500 m'], [1000, '🌤️', 'Kilometrs gaisā', 'A kilometre in the air'], [2500, '🦅', 'Ērglis', 'Eagle']],
    n => `Aizlidoji ${n} m ar lidmašīnu`, n => `Flew ${n} m with the plane`);
  tiers('rampa', 'rpLandP', 'rplp', [[1, '🛬', 'Maiga nosēšanās', 'Soft landing'], [10, '🧑‍✈️', 'Pilots', 'Pilot']],
    n => n === 1 ? 'Nosēdies ar lidmašīnu bez avārijas' : `${n} nosēšanās ar lidmašīnu bez avārijas`, n => `${n} plane landing${n > 1 ? 's' : ''} without a crash`);
  tiers('rampa', 'rpScoot', 'rps', [[50, '🛴', 'Skūteris 50 m', 'Scooter 50 m'], [150, '💨', 'Skūteris 150 m', 'Scooter 150 m'], [300, '🚀', 'Skūtera raķete', 'Scooter rocket']],
    n => `Aizlēci ${n} m ar skūteri`, n => `Jumped ${n} m on the scooter`);
  tiers('rampa', 'rpLandS', 'rpls', [[1, '🤙', 'Nolēci uz riteņiem', 'Landed it'], [10, '🛹', 'Triku meistars', 'Trick master']],
    n => n === 1 ? 'Nolaidies ar skūteri bez avārijas' : `${n} skūtera nolaišanās bez avārijas`, n => `${n} scooter landing${n > 1 ? 's' : ''} without a crash`);
  tiers('rampa', 'rpFlip', 'rpfl', [[1, '🤸', 'Salto', 'Flip'], [10, '🌀', '10 salto', '10 flips'], [50, '🎪', 'Cirka zvaigzne', 'Circus star']],
    n => n === 1 ? 'Izmeti salto gaisā' : `Kopā ${n} salto gaisā`, n => `${n} flip${n > 1 ? 's' : ''} in the air`);
  tiers('rampa', 'rpCar', 'rpc', [[100, '🚗', 'Mašīna 100 m', 'Car 100 m'], [300, '🏎️', 'Mašīna 300 m', 'Car 300 m'], [600, '🚀', 'Lidojošā mašīna', 'Flying car']],
    n => `Aizlidoji ${n} m ar mašīnu`, n => `Flew ${n} m with the car`);
  tiers('rampa', 'rpRoof', 'rpr', [[1, '🏠', 'Pa jumtiem', 'Over the roofs'], [10, '🏘️', '10 jumtu lēcieni', '10 roof bounces']],
    n => n === 1 ? 'Atlēci no mājas jumta' : `Kopā ${n} lēcieni pa jumtiem`, n => `Bounced off ${n} roof${n > 1 ? 's' : ''}`);
  tiers('rampa', 'rpCrash', 'rpx', [[1, '💥', 'Bums!', 'Boom!'], [10, '🎬', 'Kaskadieris', 'Stunt double'], [50, '🏆', 'Kino kaskadieris', 'Movie stuntman']],
    n => n === 1 ? 'Pirmā avārija mega rampā' : `${n} avārijas mega rampā`, n => `${n} crash${n > 1 ? 'es' : ''} on the mega ramp`);
  tiers('rampa', 'rpBird', 'rpb', [[1, '🐦', 'Putnu draugs', 'Bird buddy'], [10, '🪶', 'Spalvu lietus', 'Feather shower']],
    n => n === 1 ? 'Lidojumā satiki putnu (tas aizlidoja sveiks!)' : `Lidojumos satiki ${n} putnus`, n => `Bumped into ${n} bird${n > 1 ? 's' : ''} (they flew away fine!)`);
  tiers('rampa', 'rpLevel', 'rplv', [[5, '🎖️', 'Lēcējs', 'Jumper'], [10, '🏅', 'Mega lēcējs', 'Mega jumper'], [20, '👑', 'Rampas karalis', 'Ramp king']],
    n => `Sasniedzi ${n}. līmeni mega rampā`, n => `Reached level ${n} on the mega ramp`);
  // ---- Tailerija (ctx: paHarvest, paJobs, paFish, paStars, paFreed, paBoss, paPets, paObby, paGoals, paLevel, paKm, paDepth) ----
  tiers('pasaule', 'paHarvest', 'pah', [[1, '🥕', 'Pirmā raža', 'First harvest'], [50, '🧺', 'Čaklais dārznieks', 'Busy gardener'], [300, '🚜', 'Lielsaimnieks', 'Big farmer']],
    n => n === 1 ? 'Novāci pirmo ražu fermā' : `Novāci ražu ${n} reizes`, n => `Harvested ${n} crop${n > 1 ? 's' : ''}`);
  tiers('pasaule', 'paJobs', 'paj', [[1, '📦', 'Pirmā paciņa', 'First parcel'], [25, '🚚', 'Ātrais kurjers', 'Fast courier'], [100, '🏅', 'Kurjeru karalis', 'Courier king']],
    n => n === 1 ? 'Piegādāji paciņu' : `Piegādāji ${n} paciņas`, n => `Delivered ${n} parcel${n > 1 ? 's' : ''}`);
  tiers('pasaule', 'paFish', 'paf', [[1, '🎣', 'Pirmais loms', 'First catch'], [25, '🐟', 'Makšķernieks', 'Angler'], [100, '🦈', 'Jūras vilks', 'Sea wolf']],
    n => n === 1 ? 'Noķēri pirmo zivi' : `Noķēri ${n} zivis`, n => `Caught ${n} fish`);
  tiers('pasaule', 'paStars', 'pas', [[5, '⭐', 'Zvaigžņu meklētājs', 'Star seeker'], [15, '🌟', '15 zvaigznes', '15 stars'], [30, '🌠', 'Visas zvaigznes', 'All the stars']],
    n => `Atradi ${n} paslēptas zvaigznes pilsētā`, n => `Found ${n} hidden stars in the city`);
  tiers('pasaule', 'paFreed', 'pap', [[20, '🌈', 'Krāsu draugs', 'Colour friend'], [200, '🎨', 'Krāsu varonis', 'Colour hero'], [1000, '🦄', 'Pelēču glābējs', 'Saviour of the Greys']],
    n => `Atbrīvoji ${n} Pelēčus Krāsu tuneļos`, n => `Freed ${n} Greys in the Colour Tunnels`);
  tiers('pasaule', 'paBoss', 'pab', [[1, '👑', 'Karalis smaida', 'The King smiles'], [10, '🏰', '10 karaļi', '10 kings']],
    n => n === 1 ? 'Iepriecināji Pelēko karali' : `Iepriecināji Pelēko karali ${n} reizes`, n => `Cheered up the Grey King ${n} time${n > 1 ? 's' : ''}`);
  tiers('pasaule', 'paDepth', 'pad', [[5, '🪜', '5. stāvs', 'Floor 5'], [10, '⛏️', '10. stāvs', 'Floor 10'], [20, '🌋', '20. stāvs', 'Floor 20']],
    n => `Tuneļos nokļuvi līdz ${n}. stāvam`, n => `Reached floor ${n} in the tunnels`);
  tiers('pasaule', 'paPets', 'pam', [[1, '🐾', 'Pirmais draugs', 'First friend'], [5, '🐕', '5 dzīvnieki', '5 pets'], [15, '🐲', 'Visa kolekcija', 'Whole collection']],
    n => n === 1 ? 'Izšķīli mājdzīvnieku' : `Tev ir ${n} dažādi mājdzīvnieki`, n => `You have ${n} pet${n > 1 ? 's' : ''}`);
  tiers('pasaule', 'paObby', 'pao', [[1, '🧗', 'Pirmais karodziņš', 'First flag'], [5, '🗼', 'Debesu tornis', 'Sky Tower']],
    n => n === 1 ? 'Sasniedzi Debesu torņa kontrolpunktu' : 'Uzkāpi Debesu tornī līdz pašai augšai', n => n === 1 ? 'Reached a Sky Tower checkpoint' : 'Climbed the Sky Tower to the very top');
  tiers('pasaule', 'paGoals', 'pag', [[1, '⚽', 'Vārti!', 'Goal!'], [50, '🥅', 'Bombardieris', 'Top scorer']],
    n => n === 1 ? 'Iesiti vārtus' : `Iesiti ${n} vārtus`, n => `Scored ${n} goal${n > 1 ? 's' : ''}`);
  tiers('pasaule', 'paKm', 'pak', [[5, '👟', '5 kilometri', '5 kilometres'], [42, '🏃', 'Maratons', 'Marathon']],
    n => `Noskrēji ${n} km pa pilsētu`, n => `Ran ${n} km around the city`);
  tiers('pasaule', 'paLevel', 'pal', [[5, '🏙️', 'Pilsētnieks', 'Citizen'], [10, '🎖️', 'Pilsētas zvaigzne', 'City star'], [25, '👑', 'Pilsētas leģenda', 'City legend']],
    n => `Tailerijā ${n}. līmenis`, n => `Level ${n} in Tailerija`);
  tiers('pasaule', 'paSocks', 'paz', [[1, '🧦', 'Viena zeķe', 'One sock'], [10, '🧺', 'Zeķu detektīvs', 'Sock detective'], [20, '☁️', 'Visas zeķes!', 'All the socks!']],
    n => n === 1 ? 'Atradi pirmo pazudušo zeķi' : `Pa neredzamiem ceļiem atradi ${n} zeķes`, n => `Found ${n} lost sock${n > 1 ? 's' : ''} on invisible paths`);
  tiers('pasaule', 'paTasks', 'pau', [[3, '🤝', 'Labais kaimiņš', 'Good neighbour'], [18, '🎉', 'Pilsētas mīlulis', 'City favourite'], [60, '🦸', 'Bez tevis nekā', 'Lost without you']],
    n => `Izpildīji ${n} pilsētas ļaužu uzdevumus`, n => `Completed ${n} tasks for the city folk`);
  tiers('pasaule', 'paMini', 'pai', [[5, '🎪', 'Jautrais prāts', 'Fun seeker'], [50, '🤹', 'Spēļu meistars', 'Game master']],
    n => `Uzspēlēji ${n} mazās spēles pilsētā`, n => `Played ${n} mini games in the city`);

  // ---- Graffiti RPG ----
  tiers('grafiti', 'painted', 'paint', [[1, '🎨', 'Pirmais grafiti', 'First graffiti'], [10, '🖍️', '10 sienas', '10 walls'], [25, '🖌️', 'Ielu mākslinieks', 'Street artist'], [50, '🧱', '50 sienas', '50 walls'], [100, '🌈', 'Grafiti meistars', 'Graffiti master'], [250, '🏙️', '250 sienas', '250 walls'], [500, '🎭', '500 sienas', '500 walls'], [1000, '🗿', '1000 sienas', '1000 walls'], [2000, '🏛️', 'Pilsētas leģenda', 'City legend']],
    n => n === 1 ? 'Uzzīmēji pirmo sienu' : `Uzzīmēji ${n} sienas`, n => `Painted ${n} wall${n > 1 ? 's' : ''}`);
  tiers('grafiti', 'level', 'lvl', [[5, '⭐'], [10, '🌟'], [20, '✨'], [30, '💫'], [40, '☄️'], [50, '🔥'], [60, '🌙'], [70, '☀️'], [80, '🪐'], [90, '🌌'], [99, '🏅', 'Leģenda', 'Legend']].map(([n, i, t, te]) => [n, i, t || `${n}. līmenis`, te || `Level ${n}`]),
    n => `Sasniedzi ${n}. līmeni`, n => `Reached level ${n}`);
  [['⚓', 'Harbor'], ['🌃', 'Neon Heights'], ['🌳', 'Parkside'], ['🛒', 'Market Quarter'], ['🖼️', 'Art Block'], ['🌆', 'Skyline'], ['🌊', 'Riverside'], ['🏢', 'Uptown'], ['🏰', 'Crown Hill']].forEach(([i, nm], k) => { const n = k + 2;
    add('grafiti', 'city' + n, i, n === 10 ? 'Pasaules apceļotājs' : `${n}. pilsēta`, n === 10 ? 'World traveller' : `City ${n}`, `Aizbrauci uz ${n}. pilsētu – ${nm}`, `Reached city ${n} – ${nm}`, c => (c.city || 0) >= n); });
  tiers('grafiti', 'colors', 'col', [[3, '🟡', '3 krāsas', '3 colors'], [5, '🟣', '5 krāsas', '5 colors'], [10, '💠', 'Visas krāsas', 'All colors']],
    n => n === 10 ? 'Tev ir visas 10 krāsas' : `Tev ir ${n} krāsas`, n => `You own ${n} colors`);
  [['board', '🛹', 'Skeitbords', 'Skateboard'], ['scoot', '🛴', 'Skrejritenis', 'Scooter'], ['hatch', '🚗', 'Pirmā mašīna', 'First car'], ['sport', '🏎️', 'Sporta auto', 'Sports car'], ['super', '🚀', 'Superauto', 'Supercar']].forEach(([k, i, t, te]) =>
    add('grafiti', 'car' + k, i, t, te, `Nopirki: ${t.toLowerCase()}`, `Bought: ${te.toLowerCase()}`, c => (c.cars || []).includes(k)));
  tiers('grafiti', 'master', 'mast', [[1, '👌', 'Šedevrs', 'Masterpiece'], [10, '🎯', '10 šedevri', '10 masterpieces'], [50, '🧠', '50 šedevri', '50 masterpieces'], [100, '🦄', '100 šedevri', '100 masterpieces'], [250, '🎇', '250 šedevri', '250 masterpieces']],
    n => n === 1 ? 'Zīmējums ar 90%+ precizitāti' : `${n} zīmējumi ar 90%+ precizitāti`, n => `${n} drawing${n > 1 ? 's' : ''} with 90%+ accuracy`);
  add('grafiti', 'perfect', '💯', 'Gandrīz perfekts', 'Nearly perfect', 'Zīmējums ar 98%+ precizitāti', 'A drawing with 98%+ accuracy', c => (c.perfect || 0) >= 1);
  tiers('grafiti', 'bonus', 'bon', [[1, '🚆', 'Metro mākslinieks', 'Metro artist'], [10, '🚉', '10 bonusa sienas', '10 bonus walls'], [50, '🚄', '50 bonusa sienas', '50 bonus walls'], [100, '🚅', '100 bonusa sienas', '100 bonus walls']],
    n => n === 1 ? 'Uzzīmēji bonusa sienu metro' : `Uzzīmēji ${n} bonusa sienas metro`, n => `Painted ${n} metro bonus wall${n > 1 ? 's' : ''}`);
  tiers('grafiti', 'box', 'box', [[1, '📦', 'Pirmā kaste', 'First box'], [10, '🗃️', '10 kastes', '10 boxes'], [50, '🧰', '50 kastes', '50 boxes'], [100, '🏴‍☠️', 'Dārgumu mednieks', 'Treasure hunter']],
    n => n === 1 ? 'Atvēri lootboxu' : `Atvēri ${n} lootboxus`, n => `Opened ${n} loot box${n > 1 ? 'es' : ''}`);
  add('grafiti', 'legend', '🔮', 'Leģendārā kaste', 'Legendary box', 'Atvēri leģendāro lootboxu', 'Opened a legendary loot box', c => (c.legend || 0) >= 1);
  tiers('grafiti', 'escape', 'esc', [[1, '🏃', 'Aizbēgi!', 'Got away!'], [10, '💨', '10 bēgšanas', '10 escapes'], [50, '🥷', 'Ēna', 'Shadow'], [100, '🦊', 'Viltīgā lapsa', 'Sly fox']],
    n => n === 1 ? 'Aizbēgi no policijas' : `Aizbēgi no policijas ${n} reizes`, n => `Escaped the police ${n} time${n > 1 ? 's' : ''}`);
  add('grafiti', 'esc5', '🚁', 'Neuzvaramais', 'Untouchable', 'Aizbēgi ar 5 zvaigznēm', 'Escaped with 5 stars', c => (c.esc5 || 0) >= 1);
  add('grafiti', 'busted', '🚓', 'Noķerts!', 'Busted!', 'Policija tevi noķēra (gadās!)', 'The police caught you (it happens!)', c => (c.busted || 0) >= 1);
  tiers('grafiti', 'hide', 'hide', [[10, '🗑️', 'Paslēpies', 'Hide and seek'], [100, '🙈', 'Slēpšanās meistars', 'Hiding master'], [500, '🕳️', 'Neredzamais', 'Invisible']],
    n => `Paslēpies ${n} reizes`, n => `Hid ${n} times`);
  tiers('grafiti', 'eat', 'eat', [[10, '🍔', 'Gardēdis', 'Foodie'], [50, '🍕', '50 maltītes', '50 meals'], [100, '🍰', '100 maltītes', '100 meals'], [250, '🍽️', 'Šefpavārs', 'Chef']],
    n => `Paēdi kafejnīcā ${n} reizes`, n => `Ate at the café ${n} times`);
  tiers('grafiti', 'metro', 'metro', [[10, '🚇', 'Metro braucējs', 'Metro rider'], [100, '🛤️', '100 braucieni', '100 rides'], [500, '🚂', 'Mašīnists', 'Train driver']],
    n => `Brauci ar metro ${n} reizes`, n => `Rode the metro ${n} times`);
  tiers('grafiti', 'earned', 'eur', [[1000, '💶', '€1 000', '€1,000', 'eur1k'], [10000, '💰', '€10 000', '€10,000', 'eur10k'], [100000, '🏦', '€100 000', '€100,000', 'eur100k'], [1000000, '🤑', 'Miljonārs', 'Millionaire', 'eur1m']],
    n => `Kopā nopelnīji €${n.toLocaleString('lv')}`, n => `Earned €${n.toLocaleString('en')} in total`);
  tiers('grafiti', 'rich', 'rich', [[5000, '💳', 'Pilns maks', 'Full wallet', 'rich5k'], [50000, '💸', 'Bagātnieks', 'Rich kid', 'rich50k']],
    n => `Vienlaikus tev bija €${n.toLocaleString('lv')}`, n => `Had €${n.toLocaleString('en')} at once`);
  tiers('grafiti', 'night', 'night', [[10, '🦉', 'Nakts pūce', 'Night owl'], [100, '🦇', 'Nakts mākslinieks', 'Night artist']],
    n => `Uzzīmēji ${n} sienas naktī`, n => `Painted ${n} walls at night`);
  tiers('grafiti', 'items', 'item', [[10, '🎒', 'Gudrs spēlētājs', 'Smart player'], [100, '🧳', '100 priekšmeti', '100 items']],
    n => `Izmantoji ${n} priekšmetus`, n => `Used ${n} items`);

  A.byId = id => L.find(m => m.id === id);
  A.count = owned => L.filter(m => owned && owned[m.id]).length;
  A.en = () => { try { return (localStorage.getItem('twLang') || 'lv') === 'en'; } catch (e) { return false; } };
  A.title = m => A.en() ? m.te : m.t;
  A.desc = m => A.en() ? m.de : m.d;
  // Ielādē manas medaļas (vienreiz; vienlaicīgi izsaukumi gaida to pašu ielādi – citādi tukšs saraksts → vecās medaļas rādās kā jaunas)
  A.load = uid => {
    if (A.uid === uid && A._lp) return A._lp;
    A.uid = uid; A.owned = null;
    return A._lp = (async () => { let o = {}; try { o = (await firebase.database().ref('ach/' + uid).get()).val() || {}; } catch (e) {} A.owned = o; return o; })();
  };
  // Jau parādītās medaļas šajā ierīcē – katru rāda tikai vienreiz
  const seenKey = uid => 'twMedSeen:' + uid;
  const seenGet = uid => { try { return JSON.parse(localStorage.getItem(seenKey(uid)) || '{}'); } catch (e) { return {}; } };
  const seenAdd = (uid, ids) => { try { const s = seenGet(uid); ids.forEach(id => s[id] = 1); localStorage.setItem(seenKey(uid), JSON.stringify(s)); } catch (e) {} };
  // Piešķir medaļas, kuru nosacījumi izpildīti; atgriež jaunās (pēc kārtas, ne vienlaicīgi)
  A._q = Promise.resolve();
  A.sync = (uid, ctx) => A._q = A._q.catch(() => {}).then(async () => {
    await A.load(uid);
    const c = Object.assign({}, ctx);
    const fresh = L.filter(m => !A.owned[m.id] && m.ok(c));
    if (!fresh.length) return [];
    const upd = {}; fresh.forEach(m => { upd[m.id] = Date.now(); A.owned[m.id] = upd[m.id]; });
    try { await firebase.database().ref('ach/' + uid).update(upd); } catch (e) {}
    document.dispatchEvent(new Event('tw-medals'));
    const seen = seenGet(uid), show = fresh.filter(m => !seen[m.id]); seenAdd(uid, fresh.map(m => m.id));
    return show;
  });
  // Apmeklējumu dienas: pēc kārtas (n), labākā sērija (best), kopā (days). users/{uid}/visits
  const day = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  A.visit = async uid => {
    const ref = firebase.database().ref('users/' + uid + '/visits');
    let v = {}; try { v = (await ref.get()).val() || {}; } catch (e) { return v; }
    const today = day(Date.now()); if (v.last === today) return v;
    const n = v.last === day(Date.now() - 864e5) ? (v.n || 0) + 1 : 1;
    v = { last: today, n, best: Math.max(n, v.best || 0), days: (v.days || 0) + 1 };
    try { await ref.set(v); } catch (e) {}
    return v;
  };
  // Saite draugu uzaicināšanai
  A.inviteUrl = name => location.origin + '/?draugs=' + encodeURIComponent(String(name).toLowerCase());
})();
