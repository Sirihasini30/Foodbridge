const Donation = require('../models/Donation');
const FoodRequest = require('../models/FoodRequest');
const Pickup = require('../models/Pickup');
const NGO = require('../models/NGO');
const Disaster = require('../models/Disaster');
const EmergencyRequest = require('../models/EmergencyRequest');
const { calculateDistanceKm } = require('../utils/geo');

const LANGUAGE_LABELS = {
  en: 'English',
  te: 'Telugu (తెలుగు)',
  hi: 'Hindi (हिन्दी)',
};

function isGeminiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10);
}

function detectIntent(message = '') {
  const q = message.toLowerCase();
  if (/emergenc|disaster|flood|earthquake|cyclone|landslide|relief/.test(q)) {
    return 'active_emergencies';
  }
  if (/track|pickup|delivery|qr|status|assignment/.test(q)) {
    return 'track_donation';
  }
  if (/my donation|recent donation|uploaded food/.test(q)) {
    return 'my_recent_donations';
  }
  if (/nearby ngo|find ngo|show ngo|ngos/.test(q)) {
    return 'nearby_ngos';
  }
  if (/available food|near me|nearby food|find food|surplus food|food near/.test(q)) {
    return 'find_nearby_food';
  }
  return 'general';
}

/**
 * Runs strictly scoped, read-only Mongoose queries authorized for the current user.
 * Never executes raw/arbitrary queries from user or AI input.
 */
async function fetchAuthorizedContext({ user, intent, lat, lng }) {
  const hasCoords = Number.isFinite(Number(lat)) && Number.isFinite(Number(lng));
  const userLat = Number(lat);
  const userLng = Number(lng);
  const context = { intent, records: [] };

  if (intent === 'find_nearby_food') {
    const donations = await Donation.find({
      status: 'Available',
      availableQuantity: { $gt: 0 },
      safeCollectionDeadline: { $gt: new Date() },
    })
      .populate('restaurant', 'restaurantName city')
      .sort({ safeCollectionDeadline: 1 })
      .limit(8)
      .lean();

    context.records = donations.map((d) => ({
      id: d._id,
      foodName: d.foodName,
      category: d.foodCategory,
      dietaryType: d.dietaryType,
      availableQuantity: `${d.availableQuantity} ${d.quantityUnit}`,
      estimatedMeals: d.estimatedMeals,
      city: d.city,
      pickupAddress: d.pickupAddress,
      restaurant: d.restaurant?.restaurantName || 'Donor',
      deadline: d.safeCollectionDeadline,
      distanceKm:
        hasCoords && d.location?.coordinates?.length === 2
          ? calculateDistanceKm(userLat, userLng, d.location.coordinates[1], d.location.coordinates[0])
          : null,
    }));
  } else if (intent === 'my_recent_donations') {
    if (!user) {
      context.authRequired = true;
    } else if (user.role === 'RESTAURANT') {
      const myDonations = await Donation.find({ donorUser: user._id })
        .sort({ createdAt: -1 })
        .limit(6)
        .lean();
      context.records = myDonations.map((d) => ({
        id: d._id,
        foodName: d.foodName,
        status: d.status,
        availableQuantity: `${d.availableQuantity}/${d.quantity} ${d.quantityUnit}`,
        deadline: d.safeCollectionDeadline,
      }));
    } else if (user.role === 'NGO') {
      const myRequests = await FoodRequest.find({ ngoUser: user._id })
        .populate('donation', 'foodName quantityUnit')
        .sort({ createdAt: -1 })
        .limit(6)
        .lean();
      context.records = myRequests.map((r) => ({
        id: r._id,
        foodName: r.donation?.foodName || 'Donation',
        requestedQuantity: `${r.requestedQuantity} ${r.quantityUnit}`,
        status: r.status,
      }));
    }
  } else if (intent === 'track_donation') {
    if (!user) {
      context.authRequired = true;
    } else if (user.role === 'NGO') {
      const reqs = await FoodRequest.find({ ngoUser: user._id })
        .populate('donation', 'foodName')
        .sort({ updatedAt: -1 })
        .limit(5)
        .lean();
      context.records = reqs.map((r) => ({
        requestId: r._id,
        foodName: r.donation?.foodName,
        status: r.status,
        requiredDeliveryTime: r.requiredDeliveryTime,
      }));
    } else if (user.role === 'VOLUNTEER') {
      const pickups = await Pickup.find({ volunteerUser: user._id })
        .populate('donation', 'foodName pickupAddress')
        .sort({ updatedAt: -1 })
        .limit(5)
        .lean();
      context.records = pickups.map((p) => ({
        pickupId: p._id,
        foodName: p.donation?.foodName,
        pickupAddress: p.donation?.pickupAddress,
        status: p.status,
      }));
    } else if (user.role === 'RESTAURANT') {
      const donations = await Donation.find({ donorUser: user._id })
        .sort({ updatedAt: -1 })
        .limit(5)
        .lean();
      context.records = donations.map((d) => ({
        donationId: d._id,
        foodName: d.foodName,
        status: d.status,
      }));
    }
  } else if (intent === 'nearby_ngos') {
    const ngos = await NGO.find({ verificationStatus: 'APPROVED' })
      .select('ngoName organizationType city state address location')
      .limit(8)
      .lean();
    context.records = ngos.map((n) => ({
      ngoName: n.ngoName,
      organizationType: n.organizationType,
      city: n.city,
      address: n.address,
      distanceKm:
        hasCoords && n.location?.coordinates?.length === 2
          ? calculateDistanceKm(userLat, userLng, n.location.coordinates[1], n.location.coordinates[0])
          : null,
    }));
  } else if (intent === 'active_emergencies') {
    const disasters = await Disaster.find({
      verificationStatus: 'VERIFIED',
      status: 'Active',
    })
      .select('disasterName disasterType affectedLocation city priorityLevel requiredMealPackets requiredFoodQuantityKg emergencyContactName emergencyContactPhone')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean();

    const emergencyReqs = await EmergencyRequest.find({
      status: { $in: ['Pending', 'Approved', 'In Progress'] },
    })
      .select('title requiredMealPackets requiredFoodQuantityKg fulfilledQuantityKg deliveryAddress priorityLevel status')
      .limit(6)
      .lean();

    context.records = {
      verifiedDisasters: disasters,
      activeEmergencyRequests: emergencyReqs,
    };
  }

  return context;
}

function buildGeneralGuideReply({ message, user, language }) {
  const q = message.toLowerCase();
  const role = user?.role || 'GUEST';

  if (/^(hi|hello|hey|namaste|good morning|good evening)/.test(q.trim())) {
    if (language === 'te') {
      return `నమస్కారం${user ? ` ${user.fullName}` : ''}! నేను FoodBridge AI Assistant. సమీపంలోని ఆహార దానాలు, అత్యవసర సహాయం, QR పికప్ లేదా ఆహార భద్రతా నియమాల గురించి నన్ను అడగండి.`;
    }
    if (language === 'hi') {
      return `नमस्ते${user ? ` ${user.fullName}` : ''}! मैं FoodBridge AI Assistant हूँ। आप मुझसे आस-पास के भोजन दान, आपदा राहत, QR पिकअप या खाद्य सुरक्षा नियमों के बारे में पूछ सकते हैं।`;
    }
    return `Hello${user ? ` ${user.fullName}` : ''}! I'm the FoodBridge Assistant. I can look up live surplus food donations, nearby verified NGOs, active disaster relief alerts, or guide you step-by-step on donating, requesting, tracking, and QR verification. How can I help?`;
  }

  if (/pending|verif|approv/.test(q)) {
    if (language === 'te') {
      return 'కొత్త Restaurant, NGO, మరియు Disaster Coordinator ఖాతాలు భద్రత కోసం ప్రారంభంలో PENDING స్థితిలో ఉంటాయి. Admin (/admin) ఖాతాతో ఆమోదించిన తర్వాత అన్ని ఫీచర్లు యాక్టివ్ అవుతాయి.';
    }
    if (language === 'hi') {
      return 'नए Restaurant, NGO और Disaster Coordinator खाते सुरक्षा के लिए प्रारंभ में PENDING स्थिति में रहते हैं। Admin (/admin) द्वारा स्वीकृत होने के बाद सभी सुविधाएँ सक्रिय हो जाती हैं।';
    }
    return 'Account Verification Guide:\n• Newly registered Restaurant, NGO, and Disaster Coordinator accounts start in PENDING status for safety verification.\n• Once an Admin approves your account in the Admin Control Center (/admin), you can upload food, request donations, or contribute to disaster relief.\n• Volunteer accounts are verified immediately upon registration.';
  }

  if (/register.*ngo|ngo.*register|how.*ngo/.test(q)) {
    return 'How to Register an NGO:\n1. Go to /register and select "NGO / Shelter".\n2. Fill in your NGO name, registration number, organization type, address, GPS coordinates, and upload verification documents.\n3. An Admin reviews and approves your account at /admin. Once approved, you can register beneficiaries and request surplus food.';
  }

  if (/register.*restaurant|restaurant.*register/.test(q)) {
    return 'How to Register a Restaurant / Food Donor:\n1. Go to /register and select "Restaurant / Donor".\n2. Enter your restaurant/hotel/bakery name, donor type, business address, GPS location, and optional FSSAI license.\n3. Once verified by Admin, open Restaurant Dashboard → "Add Surplus Food" to publish donations.';
  }

  if (/request food|how.*request/.test(q)) {
    return 'How NGOs Request Food:\n1. Open "Nearby Food" (/nearby-food) to browse active donations by distance, category, or deadline.\n2. Click "Request Food" on a listing, enter the quantity needed (partial quantities are supported), choose a registered beneficiary, and submit.\n3. The quantity is reserved atomically so two NGOs cannot claim the same food.';
  }

  if (/distribut|beneficiar/.test(q)) {
    return 'How Food Distribution & Beneficiaries Work:\n1. NGOs register beneficiaries (orphanages, shelters, old-age homes, communities, or permitted government hospitals) under /ngo/beneficiaries.\n2. When requesting food, select the beneficiary destination.\n3. After the volunteer scans the delivery QR code, confirm receipt on your NGO Dashboard to update beneficiary distribution records.';
  }

  if (/qr|scan/.test(q)) {
    if (language === 'te') {
      return 'QR ధృవీకరణ: Restaurant అభ్యర్థనను ఆమోదించినప్పుడు ఒక ప్రత్యేక QR కోడ్ రూపొందించబడుతుంది. Volunteer పికప్ మరియు డెలివరీ సమయంలో దీనిని స్కాన్ చేసి నిర్ధారిస్తారు.';
    }
    if (language === 'hi') {
      return 'QR सत्यापन: जब Restaurant किसी अनुरोध को स्वीकार करता है, तो एक सुरक्षित QR कोड बनता है। Volunteer पिकअप और डिलीवरी के समय इसे स्कैन कर सत्यापन करते हैं।';
    }
    return 'How QR Pickup & Delivery Verification Works:\n1. When a Restaurant approves an NGO request, FoodBridge generates a secure one-time QR token (FBQR-...).\n2. At pickup, the Volunteer scans the QR code (or enters the token) on the Tracking page to mark "Food Picked Up".\n3. At the beneficiary location, scanning again confirms "Successfully Delivered". Duplicate scans are automatically blocked.';
  }

  if (/safety|safe|hygiene|expire/.test(q)) {
    if (language === 'te') {
      return 'ఆహార భద్రతా నియమాలు: గది ఉష్ణోగ్రతలో వండిన ఆహారం 4 గంటలకు మించి ఉండకూడదు. గడువు ముగిసిన ఆహారం ఆటోమేటిక్‌గా Expired అవుతుంది. పికప్ వద్ద మానవ పరిశీలన తప్పనిసరి.';
    }
    if (language === 'hi') {
      return 'खाद्य सुरक्षा नियम: कमरे के तापमान पर पका हुआ भोजन 4 घंटे से अधिक नहीं होना चाहिए। समय सीमा समाप्त होने पर दान स्वतः Expired हो जाता है। पिकअप पर मानव जांच अनिवार्य है।';
    }
    return 'FoodBridge Food Safety Rules:\n• Donors must record preparation time, storage method (Hot-Held >60°C, Refrigerated <5°C, Frozen, or Dry), allergens, and a safe collection deadline.\n• Room-temperature cooked meals exceeding 4 hours are rejected automatically.\n• Expired donations are locked automatically.\n• Appearance alone does not guarantee safety — human verification at pickup is always required.';
  }

  if (/donat|surplus|upload/.test(q)) {
    if (language === 'te') {
      return 'ఆహారం దానం చేయడానికి: Restaurant గా లాగిన్ అయి (Admin ఆమోదం తర్వాత), Dashboard లోని "Add Surplus Food" పై క్లిక్ చేసి ఆహార వివరాలు మరియు భద్రతా సమాచారం నమోదు చేయండి.';
    }
    if (language === 'hi') {
      return 'भोजन दान करने के लिए: Restaurant के रूप में लॉग इन करें (Admin सत्यापन के बाद), Dashboard में "Add Surplus Food" पर क्लिक करें और भोजन व सुरक्षा विवरण दर्ज करें।';
    }
    return 'How to Donate Surplus Food:\n1. Sign in as an Admin-verified Restaurant / Food Donor.\n2. Open Restaurant Dashboard → "Add Surplus Food".\n3. Enter food details, quantity, storage method, safe collection deadline, and acknowledge the safety declaration.\n4. Nearby NGOs are notified immediately and can request full or partial quantities.';
  }

  if (/volunteer|join/.test(q)) {
    return 'How Volunteering Works:\n1. Register as a Volunteer (auto-approved) with your area of operation and vehicle type.\n2. Open Volunteer Dashboard to claim open pickups or accept NGO/Disaster assignments.\n3. Use Live Tracking to share opt-in GPS during active deliveries and scan the QR code at pickup & drop-off.';
  }

  if (/navigat|page|menu|where/.test(q)) {
    return 'FoodBridge Navigation Guide:\n• /nearby-food — Interactive map & filters for surplus food\n• /disaster-relief — Verified emergency alerts & meal requests\n• /history — Real-time analytics charts & delivery history\n• /notifications — Live alerts & read/unread inbox\n• /profile — Profile settings & complaint submission\n• Role Dashboards — Restaurant, NGO, Volunteer, and Admin (/admin)';
  }

  const roleTip =
    role === 'RESTAURANT'
      ? 'As a Restaurant donor, you can upload surplus food, approve NGO requests, view handover QR codes, and contribute to Disaster Relief.'
      : role === 'NGO'
      ? 'As an NGO, you can discover nearby donations on the map, register beneficiaries, request partial/full quantities, assign volunteers, and confirm deliveries.'
      : role === 'VOLUNTEER'
      ? 'As a Volunteer, you can claim open pickups, share opt-in live GPS during active deliveries, and verify handovers via QR codes.'
      : role === 'DISASTER_COORDINATOR'
      ? 'As a Disaster Coordinator, you can publish verified emergency alerts, coordinate meal packet requests, and monitor relief progress.'
      : 'You can browse Nearby Food, view Disaster Relief alerts, or register as a Restaurant, NGO, Volunteer, or Disaster Coordinator.';

  if (language === 'te') {
    return `FoodBridge సహాయకుడికి స్వాగతం! ${roleTip}\n\nమీరు నన్ను ఇలా అడగవచ్చు: "Find available food near me", "Show active emergency food requests", "Show nearby NGOs", లేదా "How do food safety rules work?"`;
  }
  if (language === 'hi') {
    return `FoodBridge सहायक में आपका स्वागत है! ${roleTip}\n\nआप मुझसे पूछ सकते हैं: "Find available food near me", "Show active emergency food requests", "Show nearby NGOs", या "How do food safety rules work?"`;
  }
  return `Welcome to FoodBridge Assistant! ${roleTip}\n\nTry asking:\n• "Find available food near me."\n• "Show active emergency food requests."\n• "Show nearby NGOs."\n• "How does QR pickup verification work?"`;
}

function buildUnconfiguredReply({ message, user, language, intent, dbContext }) {
  const geminiNote = {
    en: 'Note: Built-in Database & Guide Mode active (add GEMINI_API_KEY in server/.env to enable full Gemini conversational AI).',
    te: 'గమనిక: అంతర్నిర్మిత డేటాబేస్ & గైడ్ మోడ్ సక్రియంగా ఉంది (పూర్తి Gemini AI కోసం server/.env లో GEMINI_API_KEY ని జోడించండి).',
    hi: 'नोट: बिल्ट-इन डेटाबेस और गाइड मोड सक्रिय है (पूर्ण Gemini AI के लिए server/.env में GEMINI_API_KEY जोड़ें)।',
  };

  let body = '';

  if (intent === 'general') {
    body = buildGeneralGuideReply({ message, user, language });
  } else if (dbContext.authRequired) {
    body =
      language === 'te'
        ? 'మీ వ్యక్తిగత డొనేషన్లు లేదా ట్రాకింగ్ స్థితిని చూడటానికి దయచేసి లాగిన్ చేయండి.'
        : language === 'hi'
        ? 'अपने व्यक्तिगत दान या ट्रैकिंग स्थिति देखने के लिए कृपया लॉग इन करें।'
        : 'Please log in to view your personal donations, requests, or pickup tracking status.';
  } else if (intent === 'find_nearby_food') {
    const list = dbContext.records || [];
    if (!list.length) {
      body = 'No active non-expired surplus food donations are currently available.';
    } else {
      body =
        `Available Surplus Food Donations (${list.length}):\n` +
        list
          .map(
            (d, i) =>
              `${i + 1}. ${d.foodName} (${d.dietaryType}) — ${d.availableQuantity} (~${d.estimatedMeals} meals)\n   Donor: ${d.restaurant} • ${d.pickupAddress}, ${d.city}${d.distanceKm !== null ? ` (${d.distanceKm} km away)` : ''}\n   Collect before: ${new Date(d.deadline).toLocaleString()}`
          )
          .join('\n');
    }
  } else if (intent === 'nearby_ngos') {
    const list = dbContext.records || [];
    body = list.length
      ? `Verified NGOs (${list.length}):\n` +
        list
          .map(
            (n, i) =>
              `${i + 1}. ${n.ngoName} (${n.organizationType}) — ${n.address}, ${n.city}${n.distanceKm !== null ? ` (${n.distanceKm} km away)` : ''}`
          )
          .join('\n')
      : 'No verified NGOs found right now.';
  } else if (intent === 'active_emergencies') {
    const dList = dbContext.records?.verifiedDisasters || [];
    const rList = dbContext.records?.activeEmergencyRequests || [];
    const parts = [];
    if (dList.length) {
      parts.push(
        `Verified Active Emergencies (${dList.length}):\n` +
          dList
            .map(
              (d, i) =>
                `${i + 1}. ${d.disasterName} [${d.priorityLevel}] — ${d.affectedLocation}, ${d.city}\n   Needed: ${d.requiredMealPackets} packets (${d.requiredFoodQuantityKg} kg) • Contact: ${d.emergencyContactName} (${d.emergencyContactPhone})`
            )
            .join('\n')
      );
    }
    if (rList.length) {
      parts.push(
        `Active Emergency Food Requests (${rList.length}):\n` +
          rList
            .map(
              (r, i) =>
                `${i + 1}. ${r.title} [${r.status}] — ${r.fulfilledQuantityKg}/${r.requiredFoodQuantityKg} kg fulfilled at ${r.deliveryAddress}`
            )
            .join('\n')
      );
    }
    body = parts.length ? parts.join('\n\n') : 'No active verified emergencies or emergency requests at this time.';
  } else if (Array.isArray(dbContext.records)) {
    const list = dbContext.records;
    body = list.length
      ? `Your Records (${list.length}):\n` +
        list
          .map(
            (r, i) =>
              `${i + 1}. ${r.foodName || 'Record'} — Status: ${r.status}${r.availableQuantity ? ` (${r.availableQuantity})` : ''}${r.requestedQuantity ? ` (${r.requestedQuantity})` : ''}`
          )
          .join('\n')
      : 'No matching records found for your account yet.';
  }

  return `${body}\n\n${geminiNote[language] || geminiNote.en}`;
}

async function generateChatbotResponse({ user, message, language = 'en', lat, lng }) {
  const safeLang = ['en', 'te', 'hi'].includes(language) ? language : 'en';
  const intent = detectIntent(message);
  const dbContext = await fetchAuthorizedContext({ user, intent, lat, lng });

  if (!isGeminiConfigured()) {
    return {
      aiConfigured: false,
      intent,
      dataContext: dbContext,
      reply: buildUnconfiguredReply({ message, user, language: safeLang, intent, dbContext }),
    };
  }

  const role = user?.role || 'GUEST';
  const systemInstruction = `You are "FoodBridge AI Assistant", the official assistant for FoodBridge (Smart Food Donation, Redistribution & Disaster Relief Management System).
Current User Role: ${role}.
User Name: ${user?.fullName || 'Guest'}.
Required Response Language: ${LANGUAGE_LABELS[safeLang]}. Respond ONLY in ${LANGUAGE_LABELS[safeLang]}.

Role-specific guidance:
- RESTAURANT: Explain surplus food listing, food safety compliance, request approval, and QR handover.
- NGO: Explain nearby food finder, requesting donations, beneficiary registration, volunteer assignment, and delivery confirmation.
- VOLUNTEER: Explain accepting assignments, live GPS sharing (with permission), QR pickup/delivery verification.
- DISASTER_COORDINATOR: Explain registering verified disasters, publishing emergency food requests, and monitoring relief stats.
- GUEST: Explain how to register, food safety standards, free-only donation policy (no buying/selling), and platform navigation.

Strict accuracy rules:
1. NEVER invent emergency contacts, available donations, or request statuses.
2. Only reference database items present in AUTHORIZED_DATABASE_CONTEXT below.
3. For food safety questions, emphasize that human verification and local food safety standards are always required.
4. Keep responses concise, helpful, and formatted clearly.`;

  const promptPayload = `${systemInstruction}

AUTHORIZED_DATABASE_CONTEXT (JSON):
${JSON.stringify(dbContext, null, 2)}

User Message: ${message}`;

  const primaryModel = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const candidateModels = [...new Set([primaryModel, 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite-preview', 'gemini-flash-latest'])];

  let lastError = null;
  for (const model of candidateModels) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: promptPayload }] }],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 1200,
        },
      }),
    });

    if (response.ok) {
      const data = await response.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const replyText =
        parts
          .filter((p) => p.text && !p.thought)
          .map((p) => p.text)
          .join('\n')
          .trim() || 'Unable to generate a response right now. Please try again.';

      return {
        aiConfigured: true,
        modelUsed: model,
        intent,
        dataContext: dbContext,
        reply: replyText,
      };
    }

    const errText = await response.text();
    lastError = `Gemini API request failed (${response.status}): ${errText.slice(0, 200)}`;
    if (![404, 429, 503].includes(response.status)) {
      throw new Error(lastError);
    }
  }

  throw new Error(lastError || 'Gemini API request failed.');
}

module.exports = { generateChatbotResponse, isGeminiConfigured };
