export type UILanguage = "en" | "hi" | "bn";

export interface UITranslations {
  appName: string;
  appSubtitle: string;
  disclaimerBanner: string;
  languageLabel: string;
  // Left Column
  ingestionTitle: string;
  ingestionPlaceholder: string;
  bulkHint: string;
  submitBtn: string;
  processingBtn: string;
  voiceStart: string;
  voiceStop: string;
  voiceLangLabel: string;
  voiceUnsupported: string;
  simulateBtn: string;
  stopSimulateBtn: string;
  simulatingProgress: string;
  clearQueueBtn: string;
  // Center Column
  queueTitle: string;
  tabAll: string;
  tabCritical: string;
  tabNeedsVerification: string;
  tabConfirmed: string;
  emptyQueueTitle: string;
  emptyQueueDesc: string;
  locationUnknown: string;
  headcountLabel: string;
  injuriesLabel: string;
  suggestedTeamsLabel: string;
  aiSuggestionBadge: string;
  confidenceLabel: string;
  reasonLabel: string;
  reportsMergedLabel: string;
  needsVerificationBadge: string;
  fallbackBadge: string;
  confirmBtn: string;
  editBtn: string;
  rejectBtn: string;
  saveEditBtn: string;
  cancelEditBtn: string;
  confirmedStatus: string;
  rejectedStatus: string;
  // Right Column
  mapTitle: string;
  mapRuleHint: string;
  mapPinnedCount: string;
  trustPanelTitle: string;
  runEvalBtn: string;
  runningEvalBtn: string;
  extractionAccuracy: string;
  hallucinationRate: string;
  duplicateMergePrecision: string;
  piiRedaction: string;
  evalHint: string;
  // Citizen Report Page
  citizenPortalLink: string;
  backToControlRoom: string;
  citizenPageTitle: string;
  citizenPageSubtitle: string;
  citizenTextareaPlaceholder: string;
  citizenLocationLabel: string;
  citizenLocationPlaceholder: string;
  citizenQuickTagsLabel: string;
  citizenSubmitBtn: string;
  citizenSubmittedTitle: string;
  citizenSubmittedNote: string;
  citizenAnotherBtn: string;
  realEmergencyNote: string;
}

export const TRANSLATIONS: Record<UILanguage, UITranslations> = {
  en: {
    appName: "AapdaTriage AI",
    appSubtitle: "Disaster Control-Room Triage Assistant",
    disclaimerBanner:
      "Decision-Support Prototype Only — Not a live emergency service",
    languageLabel: "UI Language",
    ingestionTitle: "Citizen Message Ingestion",
    ingestionPlaceholder:
      "Paste one or more citizen SOS messages (one per line for batch triage)",
    bulkHint: "Separate multiple messages with new lines for batch triage",
    submitBtn: "Analyze & Triage",
    processingBtn: "Triaging",
    voiceStart: "Voice Input",
    voiceStop: "Stop Listening",
    voiceLangLabel: "Speech Locale",
    voiceUnsupported: "Web Speech API is not supported in this browser",
    simulateBtn: "Simulate Cyclone Night",
    stopSimulateBtn: "Stop Simulation",
    simulatingProgress: "Streaming report",
    clearQueueBtn: "Clear Queue",
    queueTitle: "Ranked Action Queue",
    tabAll: "All",
    tabCritical: "Critical",
    tabNeedsVerification: "Needs Verification",
    tabConfirmed: "Confirmed",
    emptyQueueTitle: "No active triage reports",
    emptyQueueDesc:
      "Waiting for citizen SOS submissions from the Citizen SOS Form (/report) or operator ingestion on the left.",
    locationUnknown: "Location Unknown",
    headcountLabel: "Headcount",
    injuriesLabel: "Injuries",
    suggestedTeamsLabel: "Suggested Response Teams",
    aiSuggestionBadge: "AI Suggestion Only — Human Approval Required",
    confidenceLabel: "AI Confidence",
    reasonLabel: "Triage Rationale",
    reportsMergedLabel: "reports merged",
    needsVerificationBadge: "Needs Human Verification",
    fallbackBadge: "Offline Fallback",
    confirmBtn: "Confirm",
    editBtn: "Edit",
    rejectBtn: "Reject",
    saveEditBtn: "Save Changes",
    cancelEditBtn: "Cancel",
    confirmedStatus: "Confirmed & Mapped",
    rejectedStatus: "Rejected",
    mapTitle: "Verified Incident Map",
    mapRuleHint:
      "Pins appear only when location is known and operator clicks Confirm",
    mapPinnedCount: "Confirmed Pins",
    trustPanelTitle: "Trust & Evaluation Panel",
    runEvalBtn: "Run 10-Message Eval",
    runningEvalBtn: "Evaluating",
    extractionAccuracy: "Extraction Accuracy",
    hallucinationRate: "Hallucination Rate",
    duplicateMergePrecision: "Duplicate Merge Precision",
    piiRedaction: "PII Redaction",
    evalHint:
      "Tests PII masking, null-location non-hallucination, and duplicate merging against a 10-message labelled suite.",
    citizenPortalLink: "Citizen SOS Form",
    backToControlRoom: "Control-Room Dashboard",
    citizenPageTitle: "Send Emergency Help Message",
    citizenPageSubtitle:
      "Write or speak your message in English, Hindi, or Bengali so control-room operators can triage it",
    citizenTextareaPlaceholder:
      "Describe what is happening (e.g., Water entering ground floor in Salt Lake Sector V, 4 people trapped, 1 injured)",
    citizenLocationLabel: "Area / Landmark (Optional, if known)",
    citizenLocationPlaceholder: "e.g., Salt Lake Sector V, Gosaba, Howrah Station",
    citizenQuickTagsLabel: "Quick Add Situation",
    citizenSubmitBtn: "Send SOS Message",
    citizenSubmittedTitle: "Message Received by Triage Queue",
    citizenSubmittedNote:
      "Your phone number (if any) was automatically masked for privacy. A human operator will review and verify this report.",
    citizenAnotherBtn: "Send Another Message",
    realEmergencyNote:
      "In a real life-threatening emergency in India, call 112 (National Emergency) or 108 (Ambulance) immediately.",
  },
  hi: {
    appName: "आपदा ट्राइएज AI",
    appSubtitle: "आपदा नियंत्रण कक्ष ट्राइएज सहायक",
    disclaimerBanner:
      "केवल निर्णय-सहायता प्रोटोटाइप — यह लाइव आपातकालीन सेवा नहीं है।",
    languageLabel: "इंटरफ़ेस भाषा",
    ingestionTitle: "नागरिक संदेश इनपुट",
    ingestionPlaceholder:
      "एक या अधिक नागरिक SOS संदेश पेस्ट करें (एक से अधिक के लिए नई लाइन का उपयोग करें)...",
    bulkHint: "सुझाव: बैच ट्राइएज के लिए संदेशों को अलग-अलग लाइनों में लिखें।",
    submitBtn: "विश्लेषण और ट्राइएज करें",
    processingBtn: "प्रोसेस हो रहा है...",
    voiceStart: "वॉइस इनपुट",
    voiceStop: "सुनना बंद करें",
    voiceLangLabel: "बोलने की भाषा",
    voiceUnsupported: "इस ब्राउज़र में Web Speech API समर्थित नहीं है।",
    simulateBtn: "साइक्लोन नाइट सिमुलेट करें",
    stopSimulateBtn: "सिमुलेशन रोकें",
    simulatingProgress: "रिपोर्ट स्ट्रीम हो रही है",
    clearQueueBtn: "कतार साफ़ करें",
    queueTitle: "रैंक्ड एक्शन कतार",
    tabAll: "सभी",
    tabCritical: "अति गंभीर",
    tabNeedsVerification: "सत्यापन आवश्यक",
    tabConfirmed: "पुष्ट",
    emptyQueueTitle: "कोई सक्रिय ट्राइएज रिपोर्ट नहीं",
    emptyQueueDesc:
      "बाईं ओर संदेश दर्ज करें या 'साइक्लोन नाइट सिमुलेट करें' पर क्लिक करें।",
    locationUnknown: "स्थान अज्ञात",
    headcountLabel: "प्रभावित लोग",
    injuriesLabel: "चोटें",
    suggestedTeamsLabel: "सुझाई गई बचाव टीमें",
    aiSuggestionBadge: "केवल AI सुझाव — मानव स्वीकृति आवश्यक",
    confidenceLabel: "AI विश्वास",
    reasonLabel: "ट्राइएज कारण",
    reportsMergedLabel: "रिपोर्ट मर्ज की गईं",
    needsVerificationBadge: "मानव सत्यापन आवश्यक",
    fallbackBadge: "ऑफ़लाइन फ़ॉलबैक",
    confirmBtn: "पुष्टि करें",
    editBtn: "संपादित करें",
    rejectBtn: "अस्वीकार करें",
    saveEditBtn: "सहेजें",
    cancelEditBtn: "रद्द करें",
    confirmedStatus: "पुष्ट और मैप पर",
    rejectedStatus: "अस्वीकृत",
    mapTitle: "सत्यापित घटना मानचित्र",
    mapRuleHint:
      "पिन केवल तभी दिखते हैं जब स्थान ज्ञात हो और ऑपरेटर पुष्टि करे।",
    mapPinnedCount: "पुष्ट पिन",
    trustPanelTitle: "विश्वास और मूल्यांकन पैनल",
    runEvalBtn: "10-संदेश मूल्यांकन चलाएं",
    runningEvalBtn: "मूल्यांकन जारी...",
    extractionAccuracy: "निष्कर्षण सटीकता",
    hallucinationRate: "भ्रम (Hallucination) दर",
    duplicateMergePrecision: "डुप्लिकेट मर्ज सटीकता",
    piiRedaction: "PII मास्किंग",
    evalHint:
      "10-संदेश लेबल किए गए टेस्ट सेट पर PII मास्किंग, शून्य-स्थान नियम और डुप्लिकेट मर्ज की जांच करता है।",
    citizenPortalLink: "नागरिक SOS फॉर्म",
    backToControlRoom: "कंट्रोल-रूम डैशबोर्ड",
    citizenPageTitle: "आपातकालीन सहायता संदेश भेजें",
    citizenPageSubtitle:
      "अंग्रेजी, हिंदी या बंगाली में अपना संदेश लिखें या बोलें। हमारा सिस्टम इसे कंट्रोल-रूम ऑपरेटरों के लिए तैयार करेगा।",
    citizenTextareaPlaceholder:
      "स्थिति बताएं (जैसे: 'सॉल्ट लेक सेक्टर V में पानी भर गया है, 4 लोग फंसे हैं')...",
    citizenLocationLabel: "क्षेत्र / लैंडमार्क (वैकल्पिक, यदि ज्ञात हो)",
    citizenLocationPlaceholder: "जैसे: Salt Lake Sector V, Gosaba, Howrah",
    citizenQuickTagsLabel: "त्वरित स्थिति जोड़ें",
    citizenSubmitBtn: "SOS संदेश भेजें",
    citizenSubmittedTitle: "संदेश ट्राइएज कतार में प्राप्त हुआ",
    citizenSubmittedNote:
      "गोपनीयता के लिए आपका फ़ोन नंबर (यदि कोई हो) स्वतः छुपा दिया गया है। एक मानव ऑपरेटर इसकी समीक्षा करेगा।",
    citizenAnotherBtn: "एक और संदेश भेजें",
    realEmergencyNote:
      "भारत में वास्तविक जीवन-संकट की स्थिति में तुरंत 112 (राष्ट्रीय आपातकाल) या 108 (एम्बुलेंस) पर कॉल करें।",
  },
  bn: {
    appName: "আপদা ট্রায়াজ AI",
    appSubtitle: "দুর্যোগ কন্ট্রোল-রুম ট্রায়াজ সহায়ক",
    disclaimerBanner:
      "শুধুমাত্র সিদ্ধান্ত-সহায়ক প্রোটোটাইপ — এটি লাইভ জরুরি পরিষেবা নয়।",
    languageLabel: "ইন্টারফেস ভাষা",
    ingestionTitle: "নাগরিক বার্তা ইনপুট",
    ingestionPlaceholder:
      "এক বা একাধিক নাগরিক SOS বার্তা লিখুন (একাধিক বার্তার জন্য নতুন লাইন ব্যবহার করুন)...",
    bulkHint: "টিপস: ব্যাচ ট্রায়াজের জন্য প্রতিটি বার্তা আলাদা লাইনে লিখুন।",
    submitBtn: "বিশ্লেষণ ও ট্রায়াজ করুন",
    processingBtn: "প্রসেস হচ্ছে...",
    voiceStart: "ভয়েস ইনপুট",
    voiceStop: "শোনা বন্ধ করুন",
    voiceLangLabel: "বক্তৃতার ভাষা",
    voiceUnsupported: "এই ব্রাউজারে Web Speech API সমর্থিত নয়।",
    simulateBtn: "সাইক্লোন নাইট সিমুলেট করুন",
    stopSimulateBtn: "সিমুলেশন থামান",
    simulatingProgress: "রিপোর্ট স্ট্রিম হচ্ছে",
    clearQueueBtn: "তালিকা মুছুন",
    queueTitle: "র‍্যাঙ্কড অ্যাকশন কিউ",
    tabAll: "সব",
    tabCritical: "অতি জরুরি",
    tabNeedsVerification: "যাচাই প্রয়োজন",
    tabConfirmed: "নিশ্চিত",
    emptyQueueTitle: "কোনো সক্রিয় ট্রায়াজ রিপোর্ট নেই",
    emptyQueueDesc:
      "বাম দিকে নাগরিক বার্তা দিন অথবা 'সাইক্লোন নাইট সিমুলেট করুন' বোতামে ক্লিক করুন।",
    locationUnknown: "অবস্থান অজানা",
    headcountLabel: "আক্রান্ত মানুষ",
    injuriesLabel: "আঘাত",
    suggestedTeamsLabel: "প্রস্তাবিত উদ্ধার দল",
    aiSuggestionBadge: "শুধুমাত্র AI পরামর্শ — মানব অনুমোদন প্রয়োজন",
    confidenceLabel: "AI আত্মবিশ্বাস",
    reasonLabel: "ট্রায়াজ কারণ",
    reportsMergedLabel: "টি রিপোর্ট একত্রিত",
    needsVerificationBadge: "মানব যাচাই প্রয়োজন",
    fallbackBadge: "অফলাইন ফলব্যাক",
    confirmBtn: "নিশ্চিত করুন",
    editBtn: "সম্পাদনা",
    rejectBtn: "বাতিল",
    saveEditBtn: "সংরক্ষণ করুন",
    cancelEditBtn: "বাতিল করুন",
    confirmedStatus: "নিশ্চিত ও ম্যাপে যুক্ত",
    rejectedStatus: "বাতিলকৃত",
    mapTitle: "যাচাইকৃত ঘটনার মানচিত্র",
    mapRuleHint:
      "অবস্থান জানা থাকলে এবং অপারেটর নিশ্চিত করলেই কেবল পিন দেখাবে।",
    mapPinnedCount: "নিশ্চিত পিন",
    trustPanelTitle: "ট্রাস্ট ও মূল্যায়ন প্যানেল",
    runEvalBtn: "১০-বার্তার মূল্যায়ন চালান",
    runningEvalBtn: "মূল্যায়ন চলছে...",
    extractionAccuracy: "নিষ্কাশন নির্ভুলতা",
    hallucinationRate: "হ্যালুসিনেশন হার",
    duplicateMergePrecision: "ডুপ্লিকেট মার্জ নির্ভুলতা",
    piiRedaction: "PII সুরক্ষা",
    evalHint:
      "১০-বার্তার লেবেলযুক্ত টেস্ট সেটে PII মাস্কিং, অবস্থান-শূন্য নিয়ম এবং ডুপ্লিকেট মার্জিং পরীক্ষা করে।",
    citizenPortalLink: "নাগরিক SOS ফর্ম",
    backToControlRoom: "কন্ট্রোল-রুম ড্যাশবোর্ড",
    citizenPageTitle: "জরুরি সাহায্যের বার্তা পাঠান",
    citizenPageSubtitle:
      "ইংরেজি, বাংলা বা হিন্দিতে আপনার বার্তা লিখুন বা বলুন। কন্ট্রোল-রুম অপারেটরদের জন্য এটি সাজিয়ে পাঠানো হবে।",
    citizenTextareaPlaceholder:
      "কী হয়েছে লিখুন (যেমন: 'সল্টলেক সেক্টর ৫-এ জল ঢুকেছে, ৪ জন আটকে আছে')...",
    citizenLocationLabel: "এলাকা / ল্যান্ডমার্ক (ঐচ্ছিক, জানা থাকলে)",
    citizenLocationPlaceholder: "যেমন: Salt Lake Sector V, Gosaba, Howrah",
    citizenQuickTagsLabel: "দ্রুত পরিস্থিতি যোগ করুন",
    citizenSubmitBtn: "SOS বার্তা পাঠান",
    citizenSubmittedTitle: "বার্তা ট্রায়াজ কিউ-তে পৌঁছেছে",
    citizenSubmittedNote:
      "গোপনীয়তার জন্য আপনার ফোন নম্বর (যদি থাকে) স্বয়ংক্রিয়ভাবে গোপন করা হয়েছে। একজন অপারেটর এটি যাচাই করবেন।",
    citizenAnotherBtn: "আরেকটি বার্তা পাঠান",
    realEmergencyNote:
      "ভারতে প্রকৃত জীবন-সংশয় জরুরি অবস্থায় অবিলম্বে ১১২ (জাতীয় জরুরি) বা ১০৮ (অ্যাম্বুলেন্স)-এ কল করুন।",
  },
};
