// Precomputed Gemini outputs for demo mode (no API key needed). Generated 2026-12-05T06:27:42.707Z
const PRECOMPUTED = {
 "darbhanga-kharif": {
  "label": "Demo: Darbhanga, kharif, rainfed lowland",
  "plan": {
   "ranked_crops": [
    {
     "name": "Baadh-sahanshil Dhaan (flood-tolerant paddy)",
     "score": 92,
     "flood_tolerance": "high",
     "why": "दरभंगा के निचले खेतों में बाढ़ का खतरा रहता है। स्वर्ण-सब1 (Swarna-Sub1) या साम्भा-महसूरी-सब1 (Sambha-Mahsuri-Sub1) 14 दिन तक पानी में डूबे रहने पर भी नहीं सड़ती।",
     "risk": "अगर पानी 14 दिनों से ज्यादा समय तक लगातार भरा रहा, तो फसल को नुकसान हो सकता है।",
     "source_id": "flood-rice-1"
    },
    {
     "name": "Gehri baadh wala Dhaan (deep-water paddy)",
     "score": 85,
     "flood_tolerance": "high",
     "why": "निचली और जलजमाव वाली जमीन के लिए यह सुरक्षित विकल्प है। गहरे पानी में भी यह पौधा बढ़ता रहता है।",
     "risk": "शुरुआती दिनों में सूखा पड़ने पर पौधे का जमाव कमजोर हो सकता है।",
     "source_id": "flood-rice-2"
    },
    {
     "name": "Makhana (fox nut)",
     "score": 80,
     "flood_tolerance": "high",
     "why": "दरभंगा बेल्ट की जलमग्न जमीन और तालाब वाले निचले खेतों के लिए मखाना बहुत लाभदायक फसल है।",
     "risk": "इसके लिए खेत में लगातार पर्याप्त पानी का ठहराव जरूरी है।",
     "source_id": "flood-rice-2"
    }
   ],
   "avoid": [
    {
     "name": "Kharif Makka (kharif maize)",
     "reason": "निचली जमीन और बाढ़ वाले इलाके में मक्का पानी भराव सहन नहीं कर पाता और सड़ जाता है।"
    },
    {
     "name": "Kharif Arhar (pigeon pea)",
     "reason": "अरहर जलजमाव बिल्कुल बर्दाश्त नहीं करती। पानी भरने से जड़े गल जाती हैं।"
    }
   ],
   "calendar": [
    {
     "window": "15 June - 5 July",
     "task": "Nursery taiyari (नर्सरी तैयारी)",
     "details": "बाढ़ रोधी धान जैसे Swarna-Sub1 की नर्सरी लगाएं। जैविक खाद मिलाकर खेत तैयार रखें।"
    },
    {
     "window": "July - 15 August",
     "task": "Dhaan ropai (धान रोपाई)",
     "details": "रोपाई 15 अगस्त से पहले पूरी करें। प्रति हेक्टेयर N 100-120 kg, P2O5 50-60 kg, K2O 40-60 kg की जरूरत होती है। फॉस्फोरस रोपाई के समय ही डालें।"
    },
    {
     "window": "August - September",
     "task": "Khad aur kit niyantran (खाद एवं कीट नियंत्रण)",
     "details": "यूरिया को कल्ले निकलते और बाली बनने के समय हिस्सों में डालें। भूरा फुदका (BPH) दिखे तो पानी निकालें और नीम स्प्रे करें। ब्लास्ट रोग दिखे तो tricyclazole डालें।"
    },
    {
     "window": "October - November",
     "task": "Katai (कटाई)",
     "details": "धान की कटाई समय पर पूरी करें और खेत को रबी फसल के लिए खाली करें।"
    },
    {
     "window": "November",
     "task": "Rabi ki taiyari (रबी तैयारी)",
     "details": "बाढ़ उतरने के बाद जमीन की नमी का उपयोग करें। जीरो-टिलेज से मसूर, चना या गेहूं की समय पर बुआई करें।"
    }
   ],
   "alerts": [
    "पिछले 30 दिनों में केवल 1 मिमी बारिश हुई है और अगले 7 दिन भी बारिश नहीं है। नर्सरी को सूखने से बचाएं।",
    "हनुमाननगर ब्लॉक अत्यधिक बाढ़ संभावित क्षेत्र है। इसलिए केवल पानी सहन करने वाली किस्में ही लगाएं।"
   ]
  }
 },
 "buxar-rabi": {
  "label": "Demo: Buxar, rabi, irrigated upland",
  "plan": {
   "ranked_crops": [
    {
     "name": "Gehun (Wheat)",
     "score": 90,
     "flood_tolerance": "medium",
     "why": "Gehun rabi season ke liye sabse accha vikalp hai. Tube-well se sinchai ho sakti hai aur pH 7.1 mitti ke liye theek hai.",
     "risk": "Der se buaai karne par upaj kam ho sakti hai.",
     "source_id": "wheat-cal-1"
    },
    {
     "name": "Rabi Makka (Maize)",
     "score": 85,
     "flood_tolerance": "low",
     "why": "Bihar mein rabi makka ki kheti acchi hoti hai. Iske liye tubewell ki sinchai upyukt hai.",
     "risk": "Isme 4-5 sinchai ki zaroorat padti hai.",
     "source_id": "maize-cal-1"
    },
    {
     "name": "Masoor (Lentil)",
     "score": 80,
     "flood_tolerance": "high",
     "why": "Phosphorus kam hone par bhi zero-tillage se bina jutai ke masoor lagai ja sakti hai, nami bachti hai.",
     "risk": "Atyadhik paani bharaav se nuksaan ho sakta hai.",
     "source_id": "pulses-1"
    }
   ],
   "avoid": [
    {
     "name": "Dhaan (Kharif Paddy) in Rabi",
     "reason": "Yeh rabi season hai aur dhaan kharif ki fasal hai. Is samay dhaan nahi ugaya ja sakta."
    }
   ],
   "calendar": [
    {
     "window": "October End - November",
     "task": "Gehun aur Rabi Makka ki buaai",
     "details": "Samayik buaai se acchi upaj milti hai."
    },
    {
     "window": "November",
     "task": "Masoor ki buaai",
     "details": "Zero-tillage vidhi ka upyog karein taaki nami bani rahe."
    },
    {
     "window": "December - January",
     "task": "Gehun mein sinchai",
     "details": "CRI aur flowering stage par sinchai zaroori hai."
    },
    {
     "window": "February - March",
     "task": "Fasal ki dekhbhal",
     "details": "Rog aur keeto se bachav ke liye neem aadharit spray ka upyog karein."
    },
    {
     "window": "April",
     "task": "Gehun aur Makka ki katai",
     "details": "Fasal pakne par samay par katai karein."
    }
   ],
   "alerts": [
    "Mitti mein Phosphorus kam hai, isliye buaai ke samay hi DAP ya SSP ka upyog karein baad mein nahi.",
    "Buxar zila baadh-prabhavt kshetra hai, isliye mausam par dhyan rakhein."
   ]
  }
 }
};
