/**
 * Verified Food Photos Manifest (Strictly Keyed by food.id)
 *
 * Every entry maps ONE unique canonical food.id to ONE real local image file
 * belonging to that exact dish and state. No duplicates, no cross-state fallbacks,
 * no generic stock photos, and no AI-generated images.
 */

export interface VerifiedFoodPhotoEntry {
  foodId: string;
  imagePath: string;
  state: string;
  dishName: string;
  author: string;
  license: string;
  sourceUrl: string;
  sourceType: 'verified-photography' | 'user-uploaded' | 'project-dataset';
  sourceName: string;
}

export const VERIFIED_FOOD_PHOTOS_BY_ID: Record<string, VerifiedFoodPhotoEntry> = {
  // === KERALA (Wikimedia Commons real CC-licensed photos, converted locally to WebP <= 800px) ===
  'kerala_01': {
    foodId: 'kerala_01',
    imagePath: '/assets/food_verified/kerala_01.webp',
    state: 'Kerala',
    dishName: 'Kerala Fish Curry',
    author: 'Ramesh NG',
    license: 'CC BY-SA 2.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Kerala_spicy_Fish_Curry.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'kerala-avial-mixed-vegetables-in-coconut-curd': {
    foodId: 'kerala-avial-mixed-vegetables-in-coconut-curd',
    imagePath: '/assets/food_verified/kerala-avial-mixed-vegetables-in-coconut-curd.webp',
    state: 'Kerala',
    dishName: 'Avial (Mixed Vegetables in Coconut & Curd)',
    author: 'Samphotography',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Aviyal,Kerala_cuisine.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'kerala-puttu-with-kadala-curry-black-chickpeas': {
    foodId: 'kerala-puttu-with-kadala-curry-black-chickpeas',
    imagePath: '/assets/food_verified/kerala-puttu-with-kadala-curry-black-chickpeas.webp',
    state: 'Kerala',
    dishName: 'Puttu with Kadala Curry (Black Chickpeas)',
    author: 'Jackson John 10',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Puttu_with_kadala_curry.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'kerala-erissery-pumpkin-red-beans-in-coconut': {
    foodId: 'kerala-erissery-pumpkin-red-beans-in-coconut',
    imagePath: '/assets/food_verified/kerala-erissery-pumpkin-red-beans-in-coconut.webp',
    state: 'Kerala',
    dishName: 'Erissery (Pumpkin & Red Beans in Coconut)',
    author: 'Kavya Manohar',
    license: 'CC BY-SA 3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Erisseri.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'kerala-kalan-yam-raw-banana-in-spiced-yogurt': {
    foodId: 'kerala-kalan-yam-raw-banana-in-spiced-yogurt',
    imagePath: '/assets/food_verified/kerala-kalan-yam-raw-banana-in-spiced-yogurt.webp',
    state: 'Kerala',
    dishName: 'Kalan (Yam & Raw Banana in Spiced Yogurt)',
    author: 'Jayashree Govindarajan',
    license: 'CC BY 2.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Kalan_kerala_dish.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'kerala-idiyappam-with-fresh-coconut-milk': {
    foodId: 'kerala-idiyappam-with-fresh-coconut-milk',
    imagePath: '/assets/food_verified/kerala-idiyappam-with-fresh-coconut-milk.webp',
    state: 'Kerala',
    dishName: 'Idiyappam with Fresh Coconut Milk',
    author: 'Ramesh NG',
    license: 'CC BY-SA 2.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Idiyappam_-_Kerala.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'kerala-ela-ada-steamed-rice-jaggery-parcel': {
    foodId: 'kerala-ela-ada-steamed-rice-jaggery-parcel',
    imagePath: '/assets/food_verified/kerala-ela-ada-steamed-rice-jaggery-parcel.webp',
    state: 'Kerala',
    dishName: 'Ela Ada (Steamed Rice Jaggery Parcel)',
    author: 'Samphotography',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Ela_Ada.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'kerala-moru-curry-tempered-turmeric-buttermilk': {
    foodId: 'kerala-moru-curry-tempered-turmeric-buttermilk',
    imagePath: '/assets/food_verified/kerala-moru-curry-tempered-turmeric-buttermilk.webp',
    state: 'Kerala',
    dishName: 'Moru Curry (Tempered Turmeric Buttermilk)',
    author: 'Ranjithsiji',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Butter_milk_kuzhambu_aka_Moru_curry.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },

  // === TAMIL NADU (Wikimedia Commons real CC-licensed photos, WebP <= 800px) ===
  'tamilnadu_01': {
    foodId: 'tamilnadu_01',
    imagePath: '/assets/food_verified/tamilnadu_01.webp',
    state: 'Tamil Nadu',
    dishName: 'Kancheepuram Idli & Drumstick Sambar',
    author: 'Soumya dey',
    license: 'CC BY-SA 3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Idli_Sambar.JPG',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'tamilnadu-kollu-rasam-horse-gram-clear-broth': {
    foodId: 'tamilnadu-kollu-rasam-horse-gram-clear-broth',
    imagePath: '/assets/food_verified/tamilnadu-kollu-rasam-horse-gram-clear-broth.webp',
    state: 'Tamil Nadu',
    dishName: 'Kollu Rasam (Horse Gram Clear Broth)',
    author: "Babithajcosta (Babi's Recipes)",
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Kollu_rasam.JPG',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },

  // === TELANGANA (Wikimedia Commons real CC-licensed photo from Zaheerabad, Telangana, WebP <= 800px) ===
  'telangana_01': {
    foodId: 'telangana_01',
    imagePath: '/assets/food_verified/telangana_01.webp',
    state: 'Telangana',
    dishName: 'Jowar Roti with Palakura Pappu',
    author: 'అనిల్ ఉప్పలపాటి',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Uncultivated_Greens_with_Jowar_Roti_-_Zaheerabad.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },

  // === ANDHRA PRADESH (User-uploaded regional collage crops existing in /public/assets/food_crops/) ===
  'andhrapradesh-gutti-vankaya-koora-stuffed-brinjal-in-peanut-paste': {
    foodId: 'andhrapradesh-gutti-vankaya-koora-stuffed-brinjal-in-peanut-paste',
    imagePath: '/assets/food_crops/andhra_gutti_vankaya.png',
    state: 'Andhra Pradesh',
    dishName: 'Gutti Vankaya Koora (Stuffed Brinjal in Peanut Paste)',
    author: 'User Uploaded Project Asset',
    license: 'Project Asset',
    sourceUrl: '/assets/food_crops/andhra_gutti_vankaya.png',
    sourceType: 'user-uploaded',
    sourceName: 'Uploaded Regional Collage (Andhra Pradesh)'
  },
  'andhrapradesh-pachi-pulusu-raw-tamarind-mango-broth': {
    foodId: 'andhrapradesh-pachi-pulusu-raw-tamarind-mango-broth',
    imagePath: '/assets/food_crops/andhra_pachhi_pulusu.png',
    state: 'Andhra Pradesh',
    dishName: 'Pachi Pulusu (Raw Tamarind Mango Broth)',
    author: 'User Uploaded Project Asset',
    license: 'Project Asset',
    sourceUrl: '/assets/food_crops/andhra_pachhi_pulusu.png',
    sourceType: 'user-uploaded',
    sourceName: 'Uploaded Regional Collage (Andhra Pradesh)'
  },
  'andhrapradesh-ulava-charu-horse-gram-tangy-soup': {
    foodId: 'andhrapradesh-ulava-charu-horse-gram-tangy-soup',
    imagePath: '/assets/food_crops/andhra_ulavacharu.png',
    state: 'Andhra Pradesh',
    dishName: 'Ulava Charu (Horse Gram Tangy Soup)',
    author: 'User Uploaded Project Asset',
    license: 'Project Asset',
    sourceUrl: '/assets/food_crops/andhra_ulavacharu.png',
    sourceType: 'user-uploaded',
    sourceName: 'Uploaded Regional Collage (Andhra Pradesh)'
  },
  'andhra_02': {
    foodId: 'andhra_02',
    imagePath: '/assets/food_crops/andhra_royyala_iguru.png',
    state: 'Andhra Pradesh',
    dishName: 'Andhra Royyala Iguru (Prawn Curry)',
    author: 'User Uploaded Project Asset',
    license: 'Project Asset',
    sourceUrl: '/assets/food_crops/andhra_royyala_iguru.png',
    sourceType: 'user-uploaded',
    sourceName: 'Uploaded Regional Collage (Andhra Pradesh)'
  },

  // === KARNATAKA (User-uploaded regional collage crops existing in /public/assets/food_crops/) ===
  'karnataka-akki-roti-with-sabsige-soppu': {
    foodId: 'karnataka-akki-roti-with-sabsige-soppu',
    imagePath: '/assets/food_crops/karnataka_akki_roti.png',
    state: 'Karnataka',
    dishName: 'Akki Roti with Sabsige Soppu',
    author: 'User Uploaded Project Asset',
    license: 'Project Asset',
    sourceUrl: '/assets/food_crops/karnataka_akki_roti.png',
    sourceType: 'user-uploaded',
    sourceName: 'Uploaded Regional Collage (Karnataka)'
  },
  'karnataka-bassaru-lentil-greens-broth': {
    foodId: 'karnataka-bassaru-lentil-greens-broth',
    imagePath: '/assets/food_crops/karnataka_bassaru.png',
    state: 'Karnataka',
    dishName: 'Bassaru (Lentil & Greens Broth)',
    author: 'User Uploaded Project Asset',
    license: 'Project Asset',
    sourceUrl: '/assets/food_crops/karnataka_bassaru.png',
    sourceType: 'user-uploaded',
    sourceName: 'Uploaded Regional Collage (Karnataka)'
  },
  'karnataka_01': {
    foodId: 'karnataka_01',
    imagePath: '/assets/food_crops/karnataka_bisi_bele_bath.png',
    state: 'Karnataka',
    dishName: 'Bisi Bele Bath',
    author: 'User Uploaded Project Asset',
    license: 'Project Asset',
    sourceUrl: '/assets/food_crops/karnataka_bisi_bele_bath.png',
    sourceType: 'user-uploaded',
    sourceName: 'Uploaded Regional Collage (Karnataka)'
  },
  'karnataka-davangere-benne-dosa': {
    foodId: 'karnataka-davangere-benne-dosa',
    imagePath: '/assets/food_crops/karnataka_davangere_benne_dosa.png',
    state: 'Karnataka',
    dishName: 'Davangere Benne Dosa',
    author: 'User Uploaded Project Asset',
    license: 'Project Asset',
    sourceUrl: '/assets/food_crops/karnataka_davangere_benne_dosa.png',
    sourceType: 'user-uploaded',
    sourceName: 'Uploaded Regional Collage (Karnataka)'
  },
  'karnataka-ennegai-stuffed-brinjal-curry': {
    foodId: 'karnataka-ennegai-stuffed-brinjal-curry',
    imagePath: '/assets/food_crops/karnataka_ennegai.png',
    state: 'Karnataka',
    dishName: 'Ennegai (Stuffed Brinjal Curry)',
    author: 'User Uploaded Project Asset',
    license: 'Project Asset',
    sourceUrl: '/assets/food_crops/karnataka_ennegai.png',
    sourceType: 'user-uploaded',
    sourceName: 'Uploaded Regional Collage (Karnataka)'
  },
  'karnataka-gasagase-payasa-poppy-seed-porridge': {
    foodId: 'karnataka-gasagase-payasa-poppy-seed-porridge',
    imagePath: '/assets/food_crops/karnataka_gasagase_payasa.png',
    state: 'Karnataka',
    dishName: 'Gasagase Payasa (Poppy Seed Porridge)',
    author: 'User Uploaded Project Asset',
    license: 'Project Asset',
    sourceUrl: '/assets/food_crops/karnataka_gasagase_payasa.png',
    sourceType: 'user-uploaded',
    sourceName: 'Uploaded Regional Collage (Karnataka)'
  },
  'karnataka-heerekayi-bajji-palya-ridge-gourd': {
    foodId: 'karnataka-heerekayi-bajji-palya-ridge-gourd',
    imagePath: '/assets/food_crops/karnataka_heerekayi_palya.png',
    state: 'Karnataka',
    dishName: 'Heerekayi Bajji / Palya (Ridge Gourd)',
    author: 'User Uploaded Project Asset',
    license: 'Project Asset',
    sourceUrl: '/assets/food_crops/karnataka_heerekayi_palya.png',
    sourceType: 'user-uploaded',
    sourceName: 'Uploaded Regional Collage (Karnataka)'
  },
  'karnataka-hesaru-bele-kosambari-sprouted-moong-salad': {
    foodId: 'karnataka-hesaru-bele-kosambari-sprouted-moong-salad',
    imagePath: '/assets/food_crops/karnataka_hesaru_bele_kosambari.png',
    state: 'Karnataka',
    dishName: 'Hesaru Bele Kosambari (Sprouted Moong Salad)',
    author: 'User Uploaded Project Asset',
    license: 'Project Asset',
    sourceUrl: '/assets/food_crops/karnataka_hesaru_bele_kosambari.png',
    sourceType: 'user-uploaded',
    sourceName: 'Uploaded Regional Collage (Karnataka)'
  },
  'karnataka-hurali-kalu-saaru-horse-gram-stew': {
    foodId: 'karnataka-hurali-kalu-saaru-horse-gram-stew',
    imagePath: '/assets/food_crops/karnataka_hurali_kalu_saaru.png',
    state: 'Karnataka',
    dishName: 'Hurali Kalu Saaru (Horse Gram Stew)',
    author: 'User Uploaded Project Asset',
    license: 'Project Asset',
    sourceUrl: '/assets/food_crops/karnataka_hurali_kalu_saaru.png',
    sourceType: 'user-uploaded',
    sourceName: 'Uploaded Regional Collage (Karnataka)'
  },
  'karnataka-jolada-roti-sorghum-flatbread': {
    foodId: 'karnataka-jolada-roti-sorghum-flatbread',
    imagePath: '/assets/food_crops/karnataka_jolada_roti.png',
    state: 'Karnataka',
    dishName: 'Jolada Roti (Sorghum Flatbread)',
    author: 'User Uploaded Project Asset',
    license: 'Project Asset',
    sourceUrl: '/assets/food_crops/karnataka_jolada_roti.png',
    sourceType: 'user-uploaded',
    sourceName: 'Uploaded Regional Collage (Karnataka)'
  },
  'karnataka-majjige-huli-ash-gourd-buttermilk-stew': {
    foodId: 'karnataka-majjige-huli-ash-gourd-buttermilk-stew',
    imagePath: '/assets/food_crops/karnataka_majjige_huli.png',
    state: 'Karnataka',
    dishName: 'Majjige Huli (Ash Gourd Buttermilk Stew)',
    author: 'User Uploaded Project Asset',
    license: 'Project Asset',
    sourceUrl: '/assets/food_crops/karnataka_majjige_huli.png',
    sourceType: 'user-uploaded',
    sourceName: 'Uploaded Regional Collage (Karnataka)'
  },
  'karnataka-neer-dosa-with-coconut-chutney': {
    foodId: 'karnataka-neer-dosa-with-coconut-chutney',
    imagePath: '/assets/food_crops/karnataka_neer_dosa.png',
    state: 'Karnataka',
    dishName: 'Neer Dosa with Coconut Chutney',
    author: 'User Uploaded Project Asset',
    license: 'Project Asset',
    sourceUrl: '/assets/food_crops/karnataka_neer_dosa.png',
    sourceType: 'user-uploaded',
    sourceName: 'Uploaded Regional Collage (Karnataka)'
  },

  // === PROJECT FOOD DATASET (30 user-uploaded local photos in /public/food-dataset/) ===
  'karnataka-chitranna-lemon-rice-with-peanuts': {
    foodId: 'karnataka-chitranna-lemon-rice-with-peanuts',
    imagePath: '/food-dataset/chitranna.jpg',
    state: 'Karnataka',
    dishName: 'Chitranna (Lemon Rice with Peanuts)',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/chitranna.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'karnataka-mosaru-anna-tempered-curd-rice': {
    foodId: 'karnataka-mosaru-anna-tempered-curd-rice',
    imagePath: '/food-dataset/mosaru_anna.jpg',
    state: 'Karnataka',
    dishName: 'Mosaru Anna (Tempered Curd Rice)',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/mosaru_anna.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'karnataka-rava-idli-with-coconut-chutney': {
    foodId: 'karnataka-rava-idli-with-coconut-chutney',
    imagePath: '/food-dataset/rava_idli.jpg',
    state: 'Karnataka',
    dishName: 'Rava Idli with Coconut Chutney',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/rava_idli.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'karnataka-ragi-mudde-finger-millet-ball': {
    foodId: 'karnataka-ragi-mudde-finger-millet-ball',
    imagePath: '/food-dataset/ragi_mudde.jpg',
    state: 'Karnataka',
    dishName: 'Ragi Mudde (Finger Millet Ball)',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/ragi_mudde.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'karnataka-ragi-roti-finger-millet-flatbread': {
    foodId: 'karnataka-ragi-roti-finger-millet-flatbread',
    imagePath: '/food-dataset/ragi_roti.jpg',
    state: 'Karnataka',
    dishName: 'Ragi Roti (Finger Millet Flatbread)',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/ragi_roti.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'southindia-masala-dosa-potato-crepe': {
    foodId: 'southindia-masala-dosa-potato-crepe',
    imagePath: '/food-dataset/masala_dosa.jpg',
    state: 'Karnataka',
    dishName: 'Masala Dosa (Crisp Crepe with Spiced Potato)',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/masala_dosa.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'southindia-green-palak-dosa-spinach-crepe': {
    foodId: 'southindia-green-palak-dosa-spinach-crepe',
    imagePath: '/food-dataset/green_palak_dosa.jpg',
    state: 'Karnataka',
    dishName: 'Green Palak Dosa (Spinach Lentil Crepe)',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/green_palak_dosa.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'maharashtra-kanda-batata-poha-flattened-rice-with-peas-peanuts': {
    foodId: 'maharashtra-kanda-batata-poha-flattened-rice-with-peas-peanuts',
    imagePath: '/food-dataset/thick_poha.jpg',
    state: 'Maharashtra',
    dishName: 'Kanda Batata Poha / Thick Poha',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/thick_poha.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'southindia-idli-vada-combo-with-chutney-sambar': {
    foodId: 'southindia-idli-vada-combo-with-chutney-sambar',
    imagePath: '/food-dataset/idli_vada.jpg',
    state: 'Karnataka',
    dishName: 'Idli Vada Combo with Chutney & Sambar',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/idli_vada.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'punjab-kadai-paneer-mild-capsicum-paneer': {
    foodId: 'punjab-kadai-paneer-mild-capsicum-paneer',
    imagePath: '/food-dataset/kadai_paneer.jpg',
    state: 'Punjab',
    dishName: 'Kadai Paneer (Mild Capsicum Cottage Cheese)',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/kadai_paneer.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'northindia-traditional-yellow-daal-tadka': {
    foodId: 'northindia-traditional-yellow-daal-tadka',
    imagePath: '/food-dataset/daal.jpg',
    state: 'Uttar Pradesh',
    dishName: 'Traditional Yellow Daal Tadka',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/daal.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'punjab-sarson-ka-saag-mustard-spinach-greens': {
    foodId: 'punjab-sarson-ka-saag-mustard-spinach-greens',
    imagePath: '/food-dataset/saag.jpg',
    state: 'Punjab',
    dishName: 'Sarson Ka Saag (Mustard & Spinach Greens)',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/saag.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'punjab-gajar-ka-halwa-carrot-milk-pudding': {
    foodId: 'punjab-gajar-ka-halwa-carrot-milk-pudding',
    imagePath: '/food-dataset/carrot_halwa.jpg',
    state: 'Punjab',
    dishName: 'Gajar Ka Halwa / Carrot Halwa',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/carrot_halwa.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'andhrapradesh-pesarattu-whole-moong-sprouted-crepe': {
    foodId: 'andhrapradesh-pesarattu-whole-moong-sprouted-crepe',
    imagePath: '/food-dataset/pesarattu.jpg',
    state: 'Andhra Pradesh',
    dishName: 'Pesarattu (Whole Moong Sprouted Crepe)',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/pesarattu.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'karnataka-mangalore-buns-banana-puri': {
    foodId: 'karnataka-mangalore-buns-banana-puri',
    imagePath: '/food-dataset/mangalore_buns.jpg',
    state: 'Karnataka',
    dishName: 'Mangalore Buns (Banana-Fermented Sweet Puri)',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/mangalore_buns.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'karnataka-traditional-vegetable-palav': {
    foodId: 'karnataka-traditional-vegetable-palav',
    imagePath: '/food-dataset/palav.jpg',
    state: 'Karnataka',
    dishName: 'Karnataka Traditional Vegetable Palav',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/palav.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'centralindia-soya-chunk-pulao-high-protein': {
    foodId: 'centralindia-soya-chunk-pulao-high-protein',
    imagePath: '/food-dataset/soy_chunk_pulao.jpg',
    state: 'Madhya Pradesh',
    dishName: 'Soya Chunk Pulao (High-Protein Pilaf)',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/soy_chunk_pulao.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'northindia-spiced-vegetable-tikkis': {
    foodId: 'northindia-spiced-vegetable-tikkis',
    imagePath: '/food-dataset/veg_tikkis.jpg',
    state: 'Delhi',
    dishName: 'Spiced Vegetable Tikkis (Nutritious Veg Cutlets)',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/veg_tikkis.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'panindia-whole-wheat-toasted-vegetable-sandwich': {
    foodId: 'panindia-whole-wheat-toasted-vegetable-sandwich',
    imagePath: '/food-dataset/toasted_sandwich.jpg',
    state: 'National',
    dishName: 'Whole-Wheat Toasted Vegetable Sandwich',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/toasted_sandwich.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'southindia-kala-chana-sundal-black-chickpea-salad': {
    foodId: 'southindia-kala-chana-sundal-black-chickpea-salad',
    imagePath: '/food-dataset/black_chickpea_salad.jpg',
    state: 'Tamil Nadu',
    dishName: 'Kala Chana Sundal (Black Chickpea Salad)',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/black_chickpea_salad.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'andhrapradesh-vankaya-pachadi-roasted-brinjal-chutney': {
    foodId: 'andhrapradesh-vankaya-pachadi-roasted-brinjal-chutney',
    imagePath: '/food-dataset/brinjal_chutney.jpg',
    state: 'Andhra Pradesh',
    dishName: 'Vankaya Pachadi (Roasted Brinjal Chutney)',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/brinjal_chutney.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'national-fresh-maternal-sliced-fruit-platter': {
    foodId: 'national-fresh-maternal-sliced-fruit-platter',
    imagePath: '/food-dataset/sliced_fruits.jpg',
    state: 'National',
    dishName: 'Fresh Maternal Sliced Fruit Platter',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/sliced_fruits.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'continental-fresh-avocado-guacamole-spread': {
    foodId: 'continental-fresh-avocado-guacamole-spread',
    imagePath: '/food-dataset/guacamole.jpg',
    state: 'National',
    dishName: 'Fresh Avocado Guacamole / Avocado Mash',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/guacamole.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'national-mango-chia-seed-pudding': {
    foodId: 'national-mango-chia-seed-pudding',
    imagePath: '/food-dataset/mango_chia_pudding.jpg',
    state: 'National',
    dishName: 'Mango Chia Seed Pudding',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/mango_chia_pudding.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'national-mango-banana-chia-smoothie-bowl': {
    foodId: 'national-mango-banana-chia-smoothie-bowl',
    imagePath: '/food-dataset/mango_banana_chia_bowl.jpg',
    state: 'National',
    dishName: 'Mango-Banana Chia Smoothie Bowl',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/mango_banana_chia_bowl.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'coastalindia-traditional-fish-curry-low-mercury': {
    foodId: 'coastalindia-traditional-fish-curry-low-mercury',
    imagePath: '/food-dataset/fish_curry.jpg',
    state: 'Karnataka',
    dishName: 'Coastal Indian Fish Curry (Low-Mercury Rohu/Sardine)',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/fish_curry.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'karnataka-coastal-kori-chicken-sukka': {
    foodId: 'karnataka-coastal-kori-chicken-sukka',
    imagePath: '/food-dataset/chicken_sukka.jpg',
    state: 'Karnataka',
    dishName: 'Mangalore Kori / Chicken Sukka',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/chicken_sukka.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'southindia-homestyle-egg-gravy-curry': {
    foodId: 'southindia-homestyle-egg-gravy-curry',
    imagePath: '/food-dataset/egg_gravy.jpg',
    state: 'Karnataka',
    dishName: 'Homestyle Egg Gravy Curry',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/egg_gravy.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'southindia-spiced-pulav-with-chicken-gravy': {
    foodId: 'southindia-spiced-pulav-with-chicken-gravy',
    imagePath: '/food-dataset/pulav_with_chicken_gravy.jpg',
    state: 'Karnataka',
    dishName: 'Spiced Pulav with Chicken Gravy',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/pulav_with_chicken_gravy.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },
  'karnataka-malnad-koli-kajjaya-chicken-steamed-dumplings': {
    foodId: 'karnataka-malnad-koli-kajjaya-chicken-steamed-dumplings',
    imagePath: '/food-dataset/koli_kajjaya.jpg',
    state: 'Karnataka',
    dishName: 'Malnad Koli Kajjaya (Chicken with Steamed Dumplings)',
    author: 'User Uploaded Project Dataset',
    license: 'Project Dataset',
    sourceUrl: '/food-dataset/koli_kajjaya.jpg',
    sourceType: 'project-dataset',
    sourceName: 'PregNutri AI Food Dataset'
  },

  // === REGIONAL VERIFIED PHOTOS (public/images/foods/<state-slug>/, Wikimedia Commons CC-licensed WebP <= 800px) ===
  'kerala-olan-ash-gourd-cowpeas-in-coconut-milk': {
    foodId: 'kerala-olan-ash-gourd-cowpeas-in-coconut-milk',
    imagePath: '/images/foods/kerala/kerala-olan-ash-gourd-cowpeas-in-coconut-milk.webp',
    state: 'Kerala',
    dishName: 'Olan (Ash Gourd & Cowpeas in Coconut Milk)',
    author: 'Kavya Manohar',
    license: 'CC BY-SA 3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Olan.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'tamilnadu_02': {
    foodId: 'tamilnadu_02',
    imagePath: '/images/foods/tamil-nadu/tamilnadu_02.webp',
    state: 'Tamil Nadu',
    dishName: 'Chettinad Pepper Chicken',
    author: 'M N Swarna',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Chettinad_Chicken_Fry-Home-AndhraPradesh-005.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'tamilnadu-ven-pongal-ghee-moong-porridge': {
    foodId: 'tamilnadu-ven-pongal-ghee-moong-porridge',
    imagePath: '/images/foods/tamil-nadu/tamilnadu-ven-pongal-ghee-moong-porridge.webp',
    state: 'Tamil Nadu',
    dishName: 'Ven Pongal (Ghee Moong Porridge)',
    author: 'Thamizhpparithi Maari',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Aesthetic_Ven_Pongal.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'tamilnadu-paniyaram-with-coconut-mint-chutney': {
    foodId: 'tamilnadu-paniyaram-with-coconut-mint-chutney',
    imagePath: '/images/foods/tamil-nadu/tamilnadu-paniyaram-with-coconut-mint-chutney.webp',
    state: 'Tamil Nadu',
    dishName: 'Paniyaram with Coconut Mint Chutney',
    author: 'Ishwar',
    license: 'CC BY 2.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Kuzhi_Paniyaram.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'tamilnadu-beetroot-poriyal-with-grated-coconut': {
    foodId: 'tamilnadu-beetroot-poriyal-with-grated-coconut',
    imagePath: '/images/foods/tamil-nadu/tamilnadu-beetroot-poriyal-with-grated-coconut.webp',
    state: 'Tamil Nadu',
    dishName: 'Beetroot Poriyal with Grated Coconut',
    author: 'Pradeepraajkumar1981',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Beetroot_Poriyal_from_Tamilnadu.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'maharashtra-solkadhi-kokum-coconut-milk-elixir': {
    foodId: 'maharashtra-solkadhi-kokum-coconut-milk-elixir',
    imagePath: '/images/foods/maharashtra/maharashtra-solkadhi-kokum-coconut-milk-elixir.webp',
    state: 'Maharashtra',
    dishName: 'Solkadhi (Kokum & Coconut Milk Elixir)',
    author: 'Kashmira3091',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Solkadhi.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'maharashtra-thalipeeth-multi-grain-spiced-flatbread': {
    foodId: 'maharashtra-thalipeeth-multi-grain-spiced-flatbread',
    imagePath: '/images/foods/maharashtra/maharashtra-thalipeeth-multi-grain-spiced-flatbread.webp',
    state: 'Maharashtra',
    dishName: 'Thalipeeth (Multi-Grain Spiced Flatbread)',
    author: 'Satyajit Dhawale (Satyajit888)',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Maharashtrian_Thalipith_-_1.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'maharashtra-jowar-bhakri-sorghum-unleavened-roti': {
    foodId: 'maharashtra-jowar-bhakri-sorghum-unleavened-roti',
    imagePath: '/images/foods/maharashtra/maharashtra-jowar-bhakri-sorghum-unleavened-roti.webp',
    state: 'Maharashtra',
    dishName: 'Jowar Bhakri (Sorghum Unleavened Roti)',
    author: 'Hemal0105',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Bhakri_1.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'maharashtra-sabudana-khichdi-maternal-peanut-cumin-style': {
    foodId: 'maharashtra-sabudana-khichdi-maternal-peanut-cumin-style',
    imagePath: '/images/foods/maharashtra/maharashtra-sabudana-khichdi-maternal-peanut-cumin-style.webp',
    state: 'Maharashtra',
    dishName: 'Sabudana Khichdi (Maternal Peanut & Cumin Style)',
    author: 'Dheerajk88',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Sabudana_Khichdi_with_Sweet_curd.JPG',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'gujarat-khaman-dhokla-steamed-gram-flour-sponge': {
    foodId: 'gujarat-khaman-dhokla-steamed-gram-flour-sponge',
    imagePath: '/images/foods/gujarat/gujarat-khaman-dhokla-steamed-gram-flour-sponge.webp',
    state: 'Gujarat',
    dishName: 'Khaman Dhokla (Steamed Gram Flour Sponge)',
    author: 'Vasantdave',
    license: 'CC BY-SA 3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Khaman_dhokla_(cropped).jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'gujarat-sukhdi-whole-wheat-jaggery-ghee-fudge': {
    foodId: 'gujarat-sukhdi-whole-wheat-jaggery-ghee-fudge',
    imagePath: '/images/foods/gujarat/gujarat-sukhdi-whole-wheat-jaggery-ghee-fudge.webp',
    state: 'Gujarat',
    dishName: 'Sukhdi (Whole Wheat Jaggery Ghee Fudge)',
    author: 'Shah Naisargi',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Sukhdi_HomeMade_Mumbai.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'gujarat-handvo-vegetable-lentil-baked-cake': {
    foodId: 'gujarat-handvo-vegetable-lentil-baked-cake',
    imagePath: '/images/foods/gujarat/gujarat-handvo-vegetable-lentil-baked-cake.webp',
    state: 'Gujarat',
    dishName: 'Handvo (Vegetable Lentil Baked Cake)',
    author: 'Dkgohil',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Handavo3.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'gujarat-methi-thepla-fenugreek-whole-wheat-flatbread': {
    foodId: 'gujarat-methi-thepla-fenugreek-whole-wheat-flatbread',
    imagePath: '/images/foods/gujarat/gujarat-methi-thepla-fenugreek-whole-wheat-flatbread.webp',
    state: 'Gujarat',
    dishName: 'Methi Thepla (Fenugreek Whole Wheat Flatbread)',
    author: 'Rocky231293',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Thepla_main.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'gujarat-muthiya-steamed-fenugreek-dumplings': {
    foodId: 'gujarat-muthiya-steamed-fenugreek-dumplings',
    imagePath: '/images/foods/gujarat/gujarat-muthiya-steamed-fenugreek-dumplings.webp',
    state: 'Gujarat',
    dishName: 'Muthiya (Steamed Fenugreek Dumplings)',
    author: 'Mrudit161187',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Gujrati_Muthia.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'punjab-palak-paneer-fresh-cottage-cheese-in-spinach': {
    foodId: 'punjab-palak-paneer-fresh-cottage-cheese-in-spinach',
    imagePath: '/images/foods/punjab/punjab-palak-paneer-fresh-cottage-cheese-in-spinach.webp',
    state: 'Punjab',
    dishName: 'Palak Paneer (Fresh Cottage Cheese in Spinach)',
    author: 'DreamyFlutura11',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Palak_Paneer_(Cottage_cheese_in_spinach_gravy).jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'punjab-paneer-bhurji-with-tomatoes-peas': {
    foodId: 'punjab-paneer-bhurji-with-tomatoes-peas',
    imagePath: '/images/foods/punjab/punjab-paneer-bhurji-with-tomatoes-peas.webp',
    state: 'Punjab',
    dishName: 'Paneer Bhurji with Tomatoes & Peas',
    author: 'Mradulkapoor',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Paneer_Bhurji.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'punjab-pinni-wheat-gond-dry-fruit-ladoo': {
    foodId: 'punjab-pinni-wheat-gond-dry-fruit-ladoo',
    imagePath: '/images/foods/punjab/punjab-pinni-wheat-gond-dry-fruit-ladoo.webp',
    state: 'Punjab',
    dishName: 'Pinni (Wheat & Gond Dry Fruit Ladoo)',
    author: 'Divas Grover (original image); reprocessed by Off-shell',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Pinni_cropped.JPG',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'westbengal-shukto-bitter-gourd-veggies-in-milk-poppy-broth': {
    foodId: 'westbengal-shukto-bitter-gourd-veggies-in-milk-poppy-broth',
    imagePath: '/images/foods/west-bengal/westbengal-shukto-bitter-gourd-veggies-in-milk-poppy-broth.webp',
    state: 'West Bengal',
    dishName: 'Shukto (Bitter Gourd & Veggies in Milk Poppy Broth)',
    author: 'Billjones94',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Shukto,_a_Bengali_dish.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'westbengal-begun-bhaja-turmeric-spiced-eggplant-slice': {
    foodId: 'westbengal-begun-bhaja-turmeric-spiced-eggplant-slice',
    imagePath: '/images/foods/west-bengal/westbengal-begun-bhaja-turmeric-spiced-eggplant-slice.webp',
    state: 'West Bengal',
    dishName: 'Begun Bhaja (Turmeric Spiced Eggplant Slice)',
    author: 'Rajeeb Dutta',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Luchi_begun_bhaja-MB14.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'westbengal-mishti-doi-baked-caramelized-probiotic-yogurt': {
    foodId: 'westbengal-mishti-doi-baked-caramelized-probiotic-yogurt',
    imagePath: '/images/foods/west-bengal/westbengal-mishti-doi-baked-caramelized-probiotic-yogurt.webp',
    state: 'West Bengal',
    dishName: 'Mishti Doi (Baked Caramelized Probiotic Yogurt)',
    author: 'Kirti Poddar',
    license: 'CC BY 2.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Mishti_Doi.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'odisha-dalma-toor-dal-with-raw-papaya-pumpkin-brinjal': {
    foodId: 'odisha-dalma-toor-dal-with-raw-papaya-pumpkin-brinjal',
    imagePath: '/images/foods/odisha/odisha-dalma-toor-dal-with-raw-papaya-pumpkin-brinjal.webp',
    state: 'Odisha',
    dishName: 'Dalma (Toor Dal with Raw Papaya, Pumpkin & Brinjal)',
    author: 'Sibani',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Dalma(dish).jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'odisha-chhena-poda-baked-cottage-cheese-cake': {
    foodId: 'odisha-chhena-poda-baked-cottage-cheese-cake',
    imagePath: '/images/foods/odisha/odisha-chhena-poda-baked-cottage-cheese-cake.webp',
    state: 'Odisha',
    dishName: 'Chhena Poda (Baked Cottage Cheese Cake)',
    author: 'Subhahish Panigahi',
    license: 'CC BY-SA 3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Chenapoda.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'uttarpradesh-dahi-vada-moong-dal-dumplings-in-chilled-yogurt': {
    foodId: 'uttarpradesh-dahi-vada-moong-dal-dumplings-in-chilled-yogurt',
    imagePath: '/images/foods/uttar-pradesh/uttarpradesh-dahi-vada-moong-dal-dumplings-in-chilled-yogurt.webp',
    state: 'Uttar Pradesh',
    dishName: 'Dahi Vada (Moong Dal Dumplings in Chilled Yogurt)',
    author: 'Akshay Sanjay Agrawal',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Dahi_bhalla_or_dahi_wada_or_dahi_bada.PNG',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'gujarat-moong-dal-khichdi-with-cow-ghee': {
    foodId: 'gujarat-moong-dal-khichdi-with-cow-ghee',
    imagePath: '/images/foods/gujarat/gujarat-moong-dal-khichdi-with-cow-ghee.webp',
    state: 'Gujarat',
    dishName: 'Moong Dal Khichdi with Cow Ghee',
    author: 'Mrudit161187',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:MoongDal_Khichdi.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'gujarat-masala-chaas-with-roasted-jeera': {
    foodId: 'gujarat-masala-chaas-with-roasted-jeera',
    imagePath: '/images/foods/gujarat/gujarat-masala-chaas-with-roasted-jeera.webp',
    state: 'Gujarat',
    dishName: 'Masala Chaas with Roasted Jeera',
    author: 'Nithyasrm',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Masala_chaas.JPG',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'rajasthan-gatte-ki-sabzi-gram-flour-dumpling-curry': {
    foodId: 'rajasthan-gatte-ki-sabzi-gram-flour-dumpling-curry',
    imagePath: '/images/foods/rajasthan/rajasthan-gatte-ki-sabzi-gram-flour-dumpling-curry.webp',
    state: 'Rajasthan',
    dishName: 'Gatte Ki Sabzi (Gram Flour Dumpling Curry)',
    author: 'Kanikatwl',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Gatte_ki_sabzi_served_with_aamras_and_garlic_chutney.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'rajasthan-moong-dal-halwa-with-dry-fruits': {
    foodId: 'rajasthan-moong-dal-halwa-with-dry-fruits',
    imagePath: '/images/foods/rajasthan/rajasthan-moong-dal-halwa-with-dry-fruits.webp',
    state: 'Rajasthan',
    dishName: 'Moong Dal Halwa with Dry Fruits',
    author: 'WeakieFoo',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Moong_Dal_Halwa.JPG',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'rajasthan-bajre-ki-roti-with-cow-ghee-jaggery': {
    foodId: 'rajasthan-bajre-ki-roti-with-cow-ghee-jaggery',
    imagePath: '/images/foods/rajasthan/rajasthan-bajre-ki-roti-with-cow-ghee-jaggery.webp',
    state: 'Rajasthan',
    dishName: 'Bajre Ki Roti with Cow Ghee & Jaggery',
    author: 'Jay87.mehta',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Bajra_Roti_and_Dal.JPG',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'odisha-santula-steamed-mixed-veggies-in-milk-garlic': {
    foodId: 'odisha-santula-steamed-mixed-veggies-in-milk-garlic',
    imagePath: '/images/foods/odisha/odisha-santula-steamed-mixed-veggies-in-milk-garlic.webp',
    state: 'Odisha',
    dishName: 'Santula (Steamed Mixed Veggies in Milk & Garlic)',
    author: 'ସୁଭ ପା/Subhashish Panigrahi',
    license: 'CC BY-SA 3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Santula_Odia_Cuisine.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'assam-dhekia-xak-bhaji-fiddlehead-fern-saut': {
    foodId: 'assam-dhekia-xak-bhaji-fiddlehead-fern-saut',
    imagePath: '/images/foods/assam/assam-dhekia-xak-bhaji-fiddlehead-fern-saut.webp',
    state: 'Assam',
    dishName: 'Dhekia Xak Bhaji (Fiddlehead Fern Sauté)',
    author: 'Meghmala Choudhury',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Dhekia.Bhaji.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'puducherry_puliyodarai': {
    foodId: 'puducherry_puliyodarai',
    imagePath: '/images/foods/puducherry/puducherry_puliyodarai.webp',
    state: 'Puducherry',
    dishName: 'Puliyodarai',
    author: 'Devika',
    license: 'CC BY-SA 2.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Tamarind_rice,.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'puducherry_appam': {
    foodId: 'puducherry_appam',
    imagePath: '/images/foods/puducherry/puducherry_appam.webp',
    state: 'Puducherry',
    dishName: 'Appam (Puducherry Style)',
    author: 'Jomesh at Malayalam Wikipedia',
    license: 'CC BY 3.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Paalappam.JPG',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'puducherry_ratatouille': {
    foodId: 'puducherry_ratatouille',
    imagePath: '/images/foods/puducherry/puducherry_ratatouille.webp',
    state: 'Puducherry',
    dishName: 'Ratatouille (Puducherry Influence)',
    author: 'Marcus Guimarães',
    license: 'CC BY 2.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Ratatouille.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  },
  'national-tender-coconut-water-with-malai': {
    foodId: 'national-tender-coconut-water-with-malai',
    imagePath: '/images/foods/national/national-tender-coconut-water-with-malai.webp',
    state: 'National',
    dishName: 'Tender Coconut Water with Malai',
    author: 'Vis M',
    license: 'CC BY-SA 4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Tender_coconut_water_02.jpg',
    sourceType: 'verified-photography',
    sourceName: 'Wikimedia Commons'
  }
};

export function getVerifiedPhotoByFoodId(foodId?: string | null): VerifiedFoodPhotoEntry | null {
  if (!foodId) return null;
  return VERIFIED_FOOD_PHOTOS_BY_ID[foodId] || null;
}
