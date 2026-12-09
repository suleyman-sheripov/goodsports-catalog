(() => {
  const section = (title, items, landing = '') => ({ title, items, landing });
  const split = (keys) => keys.split(/\s+/).filter(Boolean);
  const sportswear = 'futbolnaia-forma basketbolnaia-forma voleibolnaia-forma vratarskaia-forma gandbolnaia sudeiskaia-forma tennisnaia-forma legkoatleticheskaia kupalnye-kostiumy velosipednaia-ekipirovka khokkeinaia-forma dlia-edinoborstv';
  const clothing = 'sportivnye-kostiumy futbolki longslivy maiki khudi tolstovki svitshoty olimpiiki briuki dzhoggery shorty legginsy-losiny manishki kombinezony bridzhi kyuloty iubki platia bra termobele kompressionnoe-bele dzhinsy nizhnee-bele kupalniki plavki';
  const outerwear = 'vetrovki pukhoviki demisezonnye-kurtki zhilety anoraki bombery dozhdeviki';
  const shoes = 'futzalki shipovki butsy basketbolnye-krossovki universalnye/krossovki-dlya-voleibola universalnye/krossovki-dlya-gandbola krossovki/dlya-bega universalnye/krossovki-dlya-badmintona krossovki-dlia-tennisa krossovki-dlia-padela legkoatleticheskie-shipovki bokserskie bortsovki shtangetki polucheshki sapozhki-dlia-razogreva';
  const casualShoes = 'krossovki botinki sandalii shlepantsy sapogi-i-polusapogi tapochki tufli-i-baletki';
  const accessoryGroups = [
    section('Сумки и рюкзаки', 'riukzaki sumki meshok-riukzak chemodany'),
    section('Головные уборы и текстиль', 'shapki beisbolki bandany snudy sharfy noski getry rukava napulsniki poviazka-na-golovu polotentsa setochki-dlia-volos'),
    section('Защита и поддержка', 'vratarskie-perchatki trenirovochnye-perchatki shchitki shlemy bandazhi nakolenniki teipy maski'),
    section('Спортивные аксессуары', 'kapitanskie-poviazki aksessuary-dlia-plavaniia aksessuary-dlia-khokkeia aksessuary-dlia-tennisa-badmintona atributika-bolelshchika ochki-solntsezashchitnye derzhateli-dlia-nomerov chasy-sportivnye'),
    section('Уход за обувью', 'stelki-dlia-obuvi sredstva-dlia-ukhoda'),
  ];
  const inventoryGroups = [
    section('Мячи', 'miach-dlia-futbola miach-dlia-futzala miach-dlia-basketbola miach-dlia-voleibola miach-dlia-gandbola tennisnye-miachi setka-dlia-miachei', 'category/myachi'),
    section('Для тренировки', 'konusy fishki koordinatsionnye-lestnitsy koltsa-koordinatsionnye barery stoiki vodianye-bazy skakalki trenirovochnye-poiasa trenirovochnye-parashiuty trenirovochnye-manekeny trenirovochnye-misheni gimnasticheskie-palki komplekty-inventaria'),
    section('Для матча и зала', 'sportivnye-setki basketbolnye-koltsa basketbolnoe-oborudovanie sportivnye-tablo raketki stoly-dlia-nastolnogo-tennisa kliushki shaiby'),
    section('Судейский инвентарь', 'svistki-sekundomery sudeiskie-kartochki sudeiskie-flazhki takticheskie-doski'),
    section('Дополнительный инвентарь', 'butylki podstavki-dlia-butylok nasosy nozhnitsy sportivnyi-inventar raskhodnye-materialy-dlia-dtf-pechati'),
  ];
  const ballGroups = [
    section('Командные виды спорта', 'miach-dlia-futbola miach-dlia-futzala miach-dlia-basketbola miach-dlia-voleibola miach-dlia-gandbola miach-dlia-regbi miachi-dlia-vodnogo-polo miach-dlia-florbola'),
    section('Одиночные виды спорта', 'tennisnye-miachi miachi-dlia-golfa miachi-dlia-khudozhestvennoi-gimnastiki miach-dlia-metaniia miach-boevoi'),
    section('Фитнес', 'dlia-pilatesa medboly fitboly'),
    section('Мячи и аксессуары', 'miachi-detskie setka-dlia-miachei nasosy'),
  ];
  const fitnessGroups = [
    section('Кардиотренажёры', 'begovye-dorozhki velotrenazhery ellipticheskie-trenazhery steppery'),
    section('Силовые тренажёры', 'silovye-stantsii skami-sportivnye turniki'),
    section('Свободные веса', 'ganteli giri shtangi grify diski-i-bliny'),
    section('Фитнес и йога', 'espandery kovriki-dlia-fitnesa skakalki gimnasticheskie-palki fitboly medboly dlia-pilatesa trenirovochnye-perchatki sportivnyi-inventar'),
  ];
  const outdoorGroups = [
    section('Туризм и кемпинг', 'palatki spalnye-meshki kempingovaia-mebel kresla-kachalki'),
    section('Самокаты, скейтборды и батуты', 'samokaty skeitbordy batuty aksessuary-dlia-batutov shlemy'),
    section('Водный спорт', 'aksessuary-dlia-sapbordov aksessuary-dlia-plavaniia'),
    section('Ходьба', 'palki-dlia-khodby'),
  ];
  const recoveryGroups = [
    section('Массажёры', 'vibromassazhery roliki-massazhnye miachi-massazhnye obruchi-massazhnye'),
    section('Оборудование и средства', 'massazhnye-stoly sredstva-dlia-massazha oborudovanie-dlia-reabilitatsii-i-vosstanovleniia'),
    section('Восстановление и поддержка', 'diski-balansirovochnye bandazhi nakolenniki teipy'),
  ];
  const sportGroups = [
    section('Футбол и футзал', 'futbolnaia-forma vratarskaia-forma sudeiskaia-forma futzalki shipovki butsy miach-dlia-futbola miach-dlia-futzala vratarskie-perchatki shchitki getry'),
    section('Баскетбол, волейбол и гандбол', 'basketbolnaia-forma basketbolnye-krossovki miach-dlia-basketbola basketbolnoe-oborudovanie voleibolnaia-forma universalnye/krossovki-dlya-voleibola miach-dlia-voleibola gandbolnaia universalnye/krossovki-dlya-gandbola miach-dlia-gandbola'),
    section('Теннис, падел и бадминтон', 'tennisnaia-forma krossovki-dlia-tennisa krossovki-dlia-padela universalnye/krossovki-dlya-badmintona raketki tennisnye-miachi aksessuary-dlia-tennisa-badmintona stoly-dlia-nastolnogo-tennisa'),
    section('Бег, ходьба и велоспорт', 'krossovki/dlya-bega legkoatleticheskie-shipovki legkoatleticheskaia miach-dlia-metaniia derzhateli-dlia-nomerov palki-dlia-khodby velosipednaia-ekipirovka'),
    section('Единоборства и гимнастика', 'dlia-edinoborstv bokserskie bortsovki meshki-bokserskie polucheshki sapozhki-dlia-razogreva miachi-dlia-khudozhestvennoi-gimnastiki'),
    section('Хоккей и плавание', 'khokkeinaia-forma kliushki shaiby aksessuary-dlia-khokkeia kupalnye-kostiumy kupalniki plavki aksessuary-dlia-plavaniia miachi-dlia-vodnogo-polo'),
  ];
  const tabs = [
    { id: 'adults', name: 'Взрослым', icon: 'users', audience: 'adults', groups: [
      section('Спортивная форма', sportswear, 'category/ekipirovka'),
      section('Одежда', clothing, 'category/odezhda'),
      section('Верхняя одежда', outerwear),
      section('Обувь', shoes + ' ' + casualShoes, 'category/obuv'),
      section('Аксессуары', 'getry noski riukzaki sumki meshok-riukzak shapki beisbolki vratarskie-perchatki trenirovochnye-perchatki shchitki bandazhi polotentsa'),
    ] },
    { id: 'kids', name: 'Детям', icon: 'kids', audience: 'kids', groups: [
      section('Спортивная форма', 'futbolnaia-forma/detskaya basketbolnaia-forma/detskaya vratarskaia-forma/detskaya', 'category/detskaia-ekipirovka'),
      section('Одежда', 'sportivnye-kostiumy futbolki termobele briuki shorty olimpiiki svitshoty manishki longslivy maiki tolstovki khudi bridzhi kyuloty legginsy-losiny iubki platia', 'category/odezhda'),
      section('Верхняя одежда', 'vetrovki pukhoviki zhilety bombery demisezonnye-kurtki'),
      section('Обувь', 'futzalki shipovki basketbolnye-krossovki legkoatleticheskie-shipovki krossovki butsy shlepantsy', 'category/obuv'),
      section('Аксессуары', 'getry noski riukzaki sumki meshok-riukzak shapki beisbolki vratarskie-perchatki shchitki polotentsa'),
    ] },
    { id: 'sports', name: 'Виды спорта', icon: 'trophy', groups: sportGroups },
    { id: 'clothing', name: 'Одежда', icon: 'shirt', groups: [
      section('Верх', 'futbolki longslivy maiki khudi tolstovki svitshoty olimpiiki manishki bra'),
      section('Низ', 'briuki dzhoggery shorty legginsy-losiny bridzhi kyuloty dzhinsy iubki'),
      section('Верхняя одежда', outerwear),
      section('Костюмы и платья', 'sportivnye-kostiumy kombinezony platia'),
      section('Бельё и носки', 'termobele kompressionnoe-bele nizhnee-bele noski getry'),
      section('Спортивная форма', sportswear, 'category/ekipirovka'),
    ], landing: 'category/odezhda' },
    { id: 'shoes', name: 'Обувь', icon: 'shoe', groups: [
      section('Футбол и футзал', 'futzalki shipovki butsy'),
      section('Кроссовки для спорта', 'basketbolnye-krossovki universalnye/krossovki-dlya-voleibola universalnye/krossovki-dlya-gandbola universalnye/krossovki-dlya-badmintona krossovki/dlya-bega krossovki-dlia-tennisa krossovki-dlia-padela legkoatleticheskie-shipovki'),
      section('Повседневная обувь', casualShoes),
      section('Единоборства и тренировки', 'bokserskie bortsovki shtangetki polucheshki sapozhki-dlia-razogreva'),
    ], landing: 'category/obuv' },
    { id: 'accessories', name: 'Аксессуары', icon: 'bag', groups: accessoryGroups },
    { id: 'inventory', name: 'Инвентарь', icon: 'cones', groups: inventoryGroups, landing: 'category/inventar' },
    { id: 'balls', name: 'Мячи', icon: 'ball', groups: ballGroups, landing: 'category/myachi' },
    { id: 'fitness', name: 'Фитнес и тренажёры', icon: 'dumbbell', groups: fitnessGroups },
    { id: 'outdoor', name: 'Активный отдых', icon: 'mountain', groups: outdoorGroups },
    { id: 'recovery', name: 'Массаж и восстановление', icon: 'activity', groups: recoveryGroups },
  ];
  for (const tab of tabs) {
    tab.groups = tab.groups.map((group, index) => ({ ...group, id: tab.id + '-' + index, items: split(group.items) }));
  }
  const sport = (id, title, detail, image, items, tone) => ({
    ...section(title, split(items)), id: 'sport-' + id, detail, image, tone,
  });
  const sports = [
    sport('football', 'Футбол и футзал', 'Форма, бутсы и мячи', 'media/1fd9fa83cb35b7.webp',
      'futbolnaia-forma futzalki butsy shipovki vratarskaia-forma miach-dlia-futbola miach-dlia-futzala shchitki getry sudeiskaia-forma vratarskie-perchatki', 'lime'),
    sport('running', 'Бег и лёгкая атлетика', 'Кроссовки, шиповки и форма', 'media/browse-running.webp',
      'krossovki/dlya-bega legkoatleticheskie-shipovki legkoatleticheskaia derzhateli-dlia-nomerov miach-dlia-metaniia palki-dlia-khodby', 'silver'),
    sport('fitness', 'Фитнес и тренажёры', 'Гантели, коврики и тренажёры', 'media/browse-fitness.webp',
      'ganteli kovriki-dlia-fitnesa espandery giri fitboly skakalki silovye-stantsii begovye-dorozhki velotrenazhery trenirovochnye-perchatki', 'mint'),
    sport('basketball', 'Баскетбол', 'Форма, кроссовки и мячи', 'media/147f4f5b42c1ac.webp',
      'basketbolnaia-forma basketbolnye-krossovki miach-dlia-basketbola basketbolnoe-oborudovanie basketbolnye-koltsa', 'peach'),
    sport('volleyball', 'Волейбол', 'Форма, кроссовки и мячи', 'media/112caeb90eebed.webp',
      'voleibolnaia-forma universalnye/krossovki-dlya-voleibola miach-dlia-voleibola sportivnye-setki bandazhi', 'blue'),
    sport('tennis', 'Теннис, падел и бадминтон', 'Ракетки, обувь и аксессуары', 'media/browse-tennis.webp',
      'tennisnaia-forma krossovki-dlia-tennisa krossovki-dlia-padela universalnye/krossovki-dlya-badmintona raketki tennisnye-miachi aksessuary-dlia-tennisa-badmintona stoly-dlia-nastolnogo-tennisa', 'lime'),
    sport('swimming', 'Плавание', 'Купальные костюмы, очки и шапочки', 'media/browse-swimming.webp',
      'kupalnye-kostiumy kupalniki plavki aksessuary-dlia-plavaniia miachi-dlia-vodnogo-polo', 'blue'),
    sport('boxing', 'Единоборства', 'Боксёрки, борцовки и экипировка', 'media/browse-boxing.webp',
      'dlia-edinoborstv bokserskie bortsovki meshki-bokserskie', 'silver'),
    sport('hockey', 'Хоккей', 'Форма, клюшки и шайбы', 'media/browse-hockey.webp',
      'khokkeinaia-forma kliushki shaiby aksessuary-dlia-khokkeia', 'mint'),
    sport('cycling', 'Велоспорт', 'Велоформа и аксессуары', 'media/browse-cycling.webp',
      'velosipednaia-ekipirovka shlemy butylki', 'silver'),
    sport('handball', 'Гандбол', 'Форма, обувь и мячи', 'media/browse-handball.webp',
      'gandbolnaia universalnye/krossovki-dlya-gandbola miach-dlia-gandbola', 'blue'),
    sport('gymnastics', 'Гимнастика', 'Получешки, мячи и инвентарь', 'media/browse-gymnastics.webp',
      'polucheshki sapozhki-dlia-razogreva miachi-dlia-khudozhestvennoi-gimnastiki gimnasticheskie-palki', 'peach'),
    sport('camping', 'Туризм и активный отдых', 'Кемпинг, самокаты и сапбординг', 'media/browse-camping.webp',
      'palatki spalnye-meshki kempingovaia-mebel samokaty skeitbordy batuty aksessuary-dlia-sapbordov palki-dlia-khodby', 'lime'),
  ];

  const collections = [
    { id: 'premium', name: 'Премиум', groups: [
      section('Игровая обувь', 'butsy futzalki basketbolnye-krossovki krossovki-dlia-tennisa'),
      section('Верхняя одежда', 'pukhoviki demisezonnye-kurtki vetrovki zhilety'),
      section('Для тенниса и падела', 'raketki krossovki-dlia-padela stoly-dlia-nastolnogo-tennisa'),
    ] },
    { id: 'style', name: 'Стиль', groups: [
      section('На каждый день', 'sportivnye-kostiumy futbolki khudi svitshoty dzhoggery dzhinsy'),
      section('Обувь', 'krossovki botinki sandalii shlepantsy'),
      section('Аксессуары', 'sumki riukzaki beisbolki ochki-solntsezashchitnye'),
    ] },
  ];
  for (const collection of collections) {
    collection.groups = collection.groups.map((group, index) => ({
      ...group, id: collection.id + '-' + index, items: split(group.items),
    }));
  }

  window.GS_CATALOG = tabs;
  window.GS_BROWSE = { sports, collections };
})();
