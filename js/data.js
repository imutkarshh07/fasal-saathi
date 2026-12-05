// Fasal Saathi - static data (Bihar). Sources noted per block.

// 38 districts of Bihar: approximate district-HQ coordinates + flood class.
// Flood class from BSDMA "Bihar Floods 2016" publication:
//   2 = extremely flood prone (15 districts), 1 = other flood prone (13), 0 = not classified flood prone.
const DISTRICTS = [
  { name: "Araria",        lat: 26.15, lon: 87.52, flood: 1 },
  { name: "Arwal",         lat: 25.25, lon: 84.66, flood: 0 },
  { name: "Aurangabad",    lat: 24.75, lon: 84.37, flood: 0 },
  { name: "Banka",         lat: 24.88, lon: 86.92, flood: 0 },
  { name: "Begusarai",     lat: 25.42, lon: 86.13, flood: 2 },
  { name: "Bhagalpur",     lat: 25.24, lon: 87.01, flood: 2 },
  { name: "Bhojpur",       lat: 25.56, lon: 84.66, flood: 1 },
  { name: "Buxar",         lat: 25.56, lon: 83.98, flood: 1 },
  { name: "Darbhanga",     lat: 26.15, lon: 85.90, flood: 2 },
  { name: "East Champaran",lat: 26.65, lon: 84.92, flood: 2 },
  { name: "Gaya",          lat: 24.79, lon: 85.00, flood: 0 },
  { name: "Gopalganj",     lat: 26.47, lon: 84.44, flood: 1 },
  { name: "Jamui",         lat: 24.92, lon: 86.22, flood: 0 },
  { name: "Jehanabad",     lat: 25.21, lon: 84.99, flood: 0 },
  { name: "Kaimur",        lat: 25.05, lon: 83.61, flood: 0 },
  { name: "Katihar",       lat: 25.54, lon: 87.57, flood: 2 },
  { name: "Khagaria",      lat: 25.50, lon: 86.48, flood: 2 },
  { name: "Kishanganj",    lat: 26.10, lon: 87.95, flood: 1 },
  { name: "Lakhisarai",    lat: 25.17, lon: 86.10, flood: 1 },
  { name: "Madhepura",     lat: 25.92, lon: 86.79, flood: 2 },
  { name: "Madhubani",     lat: 26.35, lon: 86.07, flood: 2 },
  { name: "Munger",        lat: 25.38, lon: 86.47, flood: 0 },
  { name: "Muzaffarpur",   lat: 26.12, lon: 85.36, flood: 2 },
  { name: "Nalanda",       lat: 25.20, lon: 85.52, flood: 1 },
  { name: "Nawada",        lat: 24.89, lon: 85.54, flood: 0 },
  { name: "Patna",         lat: 25.61, lon: 85.14, flood: 1 },
  { name: "Purnia",        lat: 25.78, lon: 87.47, flood: 1 },
  { name: "Rohtas",        lat: 24.95, lon: 84.03, flood: 0 },
  { name: "Saharsa",       lat: 25.88, lon: 86.60, flood: 2 },
  { name: "Samastipur",    lat: 25.86, lon: 85.78, flood: 2 },
  { name: "Saran",         lat: 25.78, lon: 84.75, flood: 1 },
  { name: "Sheikhpura",    lat: 25.14, lon: 85.85, flood: 1 },
  { name: "Sheohar",       lat: 26.51, lon: 85.30, flood: 2 },
  { name: "Sitamarhi",     lat: 26.59, lon: 85.49, flood: 2 },
  { name: "Siwan",         lat: 26.22, lon: 84.36, flood: 1 },
  { name: "Supaul",        lat: 26.12, lon: 86.60, flood: 2 },
  { name: "Vaishali",      lat: 25.68, lon: 85.22, flood: 2 },
  { name: "West Champaran",lat: 26.80, lon: 84.50, flood: 1 },
];

// Major rivers as coarse waypoint polylines (enough for distance-to-river scoring).
const RIVERS = {
  Ganga:      [[25.56,83.98],[25.56,84.66],[25.61,85.14],[25.42,86.13],[25.38,86.47],[25.24,87.01],[25.30,87.60]],
  Gandak:     [[27.05,84.35],[26.75,84.60],[26.47,84.85],[26.12,85.10],[25.68,85.22]],
  Kosi:       [[26.75,86.95],[26.45,86.90],[26.12,86.60],[25.88,86.60],[25.65,86.75],[25.55,87.05]],
  Bagmati:    [[26.85,85.40],[26.59,85.49],[26.35,85.75],[26.15,85.90],[25.95,86.10],[25.70,86.35]],
  BurhiGandak:[[26.65,84.92],[26.40,85.20],[26.12,85.36],[25.95,85.70],[25.70,86.05]],
  KamlaBalan: [[26.60,86.10],[26.35,86.07],[26.10,86.20],[25.90,86.35]],
  Mahananda:  [[26.45,88.10],[26.10,87.95],[25.78,87.47],[25.54,87.60]],
  Sone:       [[24.95,84.03],[25.10,84.35],[25.30,84.60],[25.55,84.80]],
  Punpun:     [[25.35,84.90],[25.30,85.10],[25.45,85.30]],
  Kiul:       [[25.17,86.10],[25.25,86.00],[25.35,85.90]],
};

// Grounded agronomy notes (the RAG knowledge base). Each note carries its source.
const ADVISORY_NOTES = [
  { id: "flood-rice-1", text: "Jahan 1-2 hafte tak paani bhara rehta hai, wahan submergence-tolerant dhaan ki kism lagao: Swarna-Sub1 ya Sambha-Mahsuri-Sub1. Ye 14 din tak doobne ke baad bhi bach jaati hain.", source: "IRRI / ICAR stress-tolerant rice catalogue" },
  { id: "flood-rice-2", text: "Gehri baadh wali (deep-water) zameen mein deep-water rice ya makhana/singhara (talab wali zameen) behtar vikalp hain; makhana Bihar ke Supaul-Darbhanga belt mein laabhdhayak hai.", source: "ICAR-RCER Patna / Bihar agri advisories" },
  { id: "flood-after-1", text: "Baadh ke baad turant short-duration fasal: tori, moong, ya rabi mein masoor/chana/gehun ki jaldi buaai. Mitti ki nami ka poora upyog karo.", source: "KVK flood-contingency advisories (Bihar)" },
  { id: "rice-cal-1", text: "Dhaan: nursery 15 June - 5 July, ropai July mein (15 August se pehle poori karo), katai October-November. SRI vidhi se paani kam lagta hai.", source: "Bihar state agri calendar / PMFBY crop calendar" },
  { id: "rice-fert-1", text: "Dhaan ke liye maadra (per hectare, soil test ke hisaab se badlaav): lagbhag N 100-120 kg, P2O5 50-60 kg, K2O 40-60 kg. Urea 3 hisson mein daalo: ropai, tillerings, panicle initiation.", source: "ICAR nutrient management guidelines" },
  { id: "wheat-cal-1", text: "Gehun: buaai 1-25 November sabse acchi (samayik); der se buaai (December) mein late-sown varieties chuno; katai April. 2-3 sinchai kaafi (CRI aur flowering).", source: "Bihar rabi advisories" },
  { id: "maize-cal-1", text: "Rabi makka (Bihar ki khasiyat): buaai October end - November, katai April-May; kharif makka buaai June-July. Rabi makka mein 4-5 sinchai.", source: "Bihar agri dept / KVK advisories" },
  { id: "pulses-1", text: "Dhaan ki katai ke baad bina jutai (zero-tillage) masoor ya chana bono: nami bachti hai, lagat kam hoti hai. Ganga-ke-dakshin ilaakon ke liye accha.", source: "ICAR-IIPR / Bihar conservation agriculture trials" },
  { id: "drought-1", text: "Sukha-prone dakshin Bihar (Gaya, Aurangabad, Nawada, Jamui, Rohtas, Kaimur, Banka): kam paani wali fasal - rabi makka, masoor, chana, arhar; dhaan mein SRI/aerobic rice; mulching karo.", source: "ICAR-CRIDA district contingency plans (Bihar)" },
  { id: "soil-1", text: "pH 6.0-7.5 zyada tar fasalon ke liye theek. pH < 5.5 ho to chuna (lime) daalo; pH > 8.5 (usar) ho to gypsum. Organic carbon kam ho to FYM/compost 5 tonne/ha aur green manure (dhaincha) jodo.", source: "Soil Health Card scheme guidelines" },
  { id: "soil-2", text: "Nitrogen kam ho to urea badhao aur moong/urad jaise dalhan fasal rotation mein lao. Phosphorus kam ho to DAP/SSP buaai ke samay hi daalo (baad mein nahi).", source: "Soil Health Card scheme guidelines" },
  { id: "pest-1", text: "Dhaan mein brown plant hopper ho to paani khada na rakho, neem-based spray; blast ho to tricyclazole. Gehun mein yellow rust dikhe to propiconazole. Hamesha pahle neem/javik, phir chemical.", source: "ICAR IPM advisories" },
  { id: "jute-1", text: "Purnia-Katihar-Kishanganj belt mein baadh-sahanshil jute (paat) accha vikalp hai; paani bhari zameen bardasht karta hai.", source: "CRIJAF / Bihar agri advisories" },
];

// Canonical demo profiles (precomputed AI outputs keyed by these ids).
const SAMPLE_PROFILES = [
  {
    id: "darbhanga-kharif",
    label: "Demo: Darbhanga, kharif, rainfed lowland",
    profile: { district: "Darbhanga", block: "Hanumannagar", landType: "lowland", irrigation: "rainfed", season: "kharif", areaHa: 0.8 },
    soil: { ph: 6.4, n: "low", p: "medium", k: "medium", oc: 0.48 },
  },
  {
    id: "buxar-rabi",
    label: "Demo: Buxar, rabi, irrigated upland",
    profile: { district: "Buxar", block: "Buxar Sadar", landType: "upland", irrigation: "tubewell", season: "rabi", areaHa: 1.2 },
    soil: { ph: 7.1, n: "medium", p: "low", k: "high", oc: 0.62 },
  },
];
