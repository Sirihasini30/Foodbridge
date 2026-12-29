const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const NGO = require('../models/NGO');
const Volunteer = require('../models/Volunteer');
const Beneficiary = require('../models/Beneficiary');
const Donation = require('../models/Donation');
const Disaster = require('../models/Disaster');
const EmergencyRequest = require('../models/EmergencyRequest');
const Notification = require('../models/Notification');

async function seedDemoRecords() {
  await Promise.all([
    User.deleteMany({ isDemoData: true }),
    Restaurant.deleteMany({ isDemoData: true }),
    NGO.deleteMany({ isDemoData: true }),
    Volunteer.deleteMany({ isDemoData: true }),
    Beneficiary.deleteMany({ isDemoData: true }),
    Donation.deleteMany({ isDemoData: true }),
    Disaster.deleteMany({ isDemoData: true }),
    EmergencyRequest.deleteMany({ isDemoData: true }),
    Notification.deleteMany({ isDemoData: true }),
  ]);

    const demoPassword = 'Password@123';

    const adminUser = await User.create({
      fullName: 'System Administrator',
      email: 'admin@foodbridge.demo',
      password: demoPassword,
      phone: '+91-9000000001',
      role: 'ADMIN',
      address: 'FoodBridge HQ, Banjara Hills',
      city: 'Hyderabad',
      state: 'Telangana',
      location: { type: 'Point', coordinates: [78.4482, 17.4156] },
      isVerified: true,
      verificationStatus: 'APPROVED',
      isDemoData: true,
    });

    const restUser1 = await User.create({
      fullName: 'Ramesh Rao',
      email: 'restaurant@foodbridge.demo',
      password: demoPassword,
      phone: '+91-9000000002',
      role: 'RESTAURANT',
      address: 'Road No. 12, Jubilee Hills',
      city: 'Hyderabad',
      state: 'Telangana',
      location: { type: 'Point', coordinates: [78.4071, 17.4319] },
      isVerified: true,
      verificationStatus: 'APPROVED',
      isDemoData: true,
    });

    const restUser2 = await User.create({
      fullName: 'Meera Kapoor',
      email: 'bakery@foodbridge.demo',
      password: demoPassword,
      phone: '+91-9000000003',
      role: 'RESTAURANT',
      address: 'Madhapur Main Road',
      city: 'Hyderabad',
      state: 'Telangana',
      location: { type: 'Point', coordinates: [78.3915, 17.4483] },
      isVerified: true,
      verificationStatus: 'APPROVED',
      isDemoData: true,
    });

    const ngoUser = await User.create({
      fullName: 'Ananya Sharma',
      email: 'ngo@foodbridge.demo',
      password: demoPassword,
      phone: '+91-9000000004',
      role: 'NGO',
      address: 'Ameerpet Community Block',
      city: 'Hyderabad',
      state: 'Telangana',
      location: { type: 'Point', coordinates: [78.4487, 17.4375] },
      isVerified: true,
      verificationStatus: 'APPROVED',
      isDemoData: true,
    });

    const volunteerUser = await User.create({
      fullName: 'Karthik Reddy',
      email: 'volunteer@foodbridge.demo',
      password: demoPassword,
      phone: '+91-9000000005',
      role: 'VOLUNTEER',
      address: 'Begumpet Station Road',
      city: 'Hyderabad',
      state: 'Telangana',
      location: { type: 'Point', coordinates: [78.467, 17.444] },
      isVerified: true,
      verificationStatus: 'APPROVED',
      isDemoData: true,
    });

    const coordUser = await User.create({
      fullName: 'Dr. Vikram Verma',
      email: 'coordinator@foodbridge.demo',
      password: demoPassword,
      phone: '+91-9000000006',
      role: 'DISASTER_COORDINATOR',
      address: 'Disaster Response Wing, Secunderabad',
      city: 'Hyderabad',
      state: 'Telangana',
      location: { type: 'Point', coordinates: [78.4983, 17.4399] },
      coordinatorOrganization: 'State Emergency Food Response Unit',
      authorizationDetails: 'SEFRU-AUTH-2026-09',
      isVerified: true,
      verificationStatus: 'APPROVED',
      isDemoData: true,
    });

    const restaurant1 = await Restaurant.create({
      user: restUser1._id,
      restaurantName: 'Green Leaf Grand Kitchen',
      restaurantType: 'Restaurant',
      businessAddress: 'Road No. 12, Jubilee Hills, Hyderabad',
      city: 'Hyderabad',
      state: 'Telangana',
      location: { type: 'Point', coordinates: [78.4071, 17.4319] },
      contactPerson: 'Ramesh Rao',
      contactPhone: '+91-9000000002',
      contactEmail: 'restaurant@foodbridge.demo',
      fssaiLicense: 'FSSAI-DEMO-100234',
      verificationStatus: 'APPROVED',
      totalDonations: 2,
      successfulDonations: 0,
      isDemoData: true,
    });

    const restaurant2 = await Restaurant.create({
      user: restUser2._id,
      restaurantName: 'Sunrise Artisan Bakery',
      restaurantType: 'Bakery',
      businessAddress: 'Madhapur Main Road, Hyderabad',
      city: 'Hyderabad',
      state: 'Telangana',
      location: { type: 'Point', coordinates: [78.3915, 17.4483] },
      contactPerson: 'Meera Kapoor',
      contactPhone: '+91-9000000003',
      contactEmail: 'bakery@foodbridge.demo',
      fssaiLicense: 'FSSAI-DEMO-200981',
      verificationStatus: 'APPROVED',
      totalDonations: 1,
      isDemoData: true,
    });

    const ngo = await NGO.create({
      user: ngoUser._id,
      ngoName: 'HopeHands Charitable Foundation',
      registrationNumber: 'NGO-DEMO-TS-2026-441',
      organizationType: 'NGO',
      address: 'Ameerpet Community Block, Hyderabad',
      city: 'Hyderabad',
      state: 'Telangana',
      location: { type: 'Point', coordinates: [78.4487, 17.4375] },
      contactPhone: '+91-9000000004',
      verificationStatus: 'APPROVED',
      isDemoData: true,
    });

    await Volunteer.create({
      user: volunteerUser._id,
      availability: 'AVAILABLE',
      areaOfOperation: 'Central & West Hyderabad',
      city: 'Hyderabad',
      vehicleType: 'Van',
      contactNumber: '+91-9000000005',
      currentLocation: { type: 'Point', coordinates: [78.467, 17.444] },
      isDemoData: true,
    });

    await Beneficiary.insertMany([
      {
        ngo: ngo._id,
        createdBy: ngoUser._id,
        name: 'Sneha Sadan Orphanage',
        category: 'Orphanage',
        address: 'SR Nagar Lane 4, Hyderabad',
        city: 'Hyderabad',
        state: 'Telangana',
        location: { type: 'Point', coordinates: [78.442, 17.441] },
        contactPerson: 'Lakshmi Devi',
        contactPhone: '+91-9000000011',
        estimatedPeople: 85,
        dailyFoodRequirementKg: 35,
        isDemoData: true,
      },
      {
        ngo: ngo._id,
        createdBy: ngoUser._id,
        name: 'Ashraya Night Shelter',
        category: 'Homeless Shelter',
        address: 'Nampally Station Road, Hyderabad',
        city: 'Hyderabad',
        state: 'Telangana',
        location: { type: 'Point', coordinates: [78.468, 17.392] },
        contactPerson: 'Suresh Babu',
        contactPhone: '+91-9000000012',
        estimatedPeople: 120,
        dailyFoodRequirementKg: 50,
        isDemoData: true,
      },
    ]);

    const now = Date.now();
    await Donation.insertMany([
      {
        restaurant: restaurant1._id,
        donorUser: restUser1._id,
        foodName: 'Vegetable Pulao & Dal Tadka Trays',
        description: 'Freshly prepared surplus banquet trays kept hot-held in insulated steel containers.',
        foodCategory: 'Cooked Meals',
        dietaryType: 'Vegetarian',
        quantity: 25,
        availableQuantity: 25,
        reservedQuantity: 0,
        quantityUnit: 'kg',
        estimatedMeals: 62,
        preparationTime: new Date(now - 60 * 60 * 1000),
        storageMethod: 'Hot-Held (>60C)',
        safeCollectionDeadline: new Date(now + 4 * 60 * 60 * 1000),
        handlingDetails: 'Sealed gastronorm pans; bring insulated carrier.',
        allergens: ['Dairy (Ghee)'],
        safetyWarnings: [
          'Human verification required: Appearance alone does not guarantee food safety. Recipients and volunteers must verify temperature, packaging, and applicable FSSAI/local food safety standards at pickup.',
        ],
        safetyAcknowledged: true,
        pickupAddress: 'Road No. 12, Jubilee Hills, Hyderabad',
        city: 'Hyderabad',
        location: { type: 'Point', coordinates: [78.4071, 17.4319] },
        pickupInstructions: 'Use service entrance near parking gate B.',
        status: 'Available',
        isDemoData: true,
      },
      {
        restaurant: restaurant2._id,
        donorUser: restUser2._id,
        foodName: 'Whole Wheat Bread Loaves & Multigrain Buns',
        description: 'Day-end surplus baked goods packed in food-grade sealed bags.',
        foodCategory: 'Bakery & Bread',
        dietaryType: 'Vegetarian',
        quantity: 40,
        availableQuantity: 40,
        reservedQuantity: 0,
        quantityUnit: 'packets',
        estimatedMeals: 40,
        preparationTime: new Date(now - 3 * 60 * 60 * 1000),
        storageMethod: 'Room Temperature (Dry)',
        safeCollectionDeadline: new Date(now + 14 * 60 * 60 * 1000),
        handlingDetails: 'Individually sealed packets.',
        allergens: ['Gluten', 'Wheat'],
        safetyWarnings: [
          'Human verification required: Appearance alone does not guarantee food safety. Recipients and volunteers must verify temperature, packaging, and applicable FSSAI/local food safety standards at pickup.',
        ],
        safetyAcknowledged: true,
        pickupAddress: 'Madhapur Main Road, Hyderabad',
        city: 'Hyderabad',
        location: { type: 'Point', coordinates: [78.3915, 17.4483] },
        pickupInstructions: 'Ask at main bakery counter.',
        status: 'Available',
        isDemoData: true,
      },
    ]);

    const disaster = await Disaster.create({
      coordinator: coordUser._id,
      organizationName: 'State Emergency Food Response Unit',
      disasterName: 'Musi Basin Flash Flood Relief',
      disasterType: 'Flood',
      description: 'Low-lying riverside colonies require immediate ready-to-eat meal packets and dry rations.',
      affectedLocation: 'Chaderghat & Amberpet Relief Camps',
      city: 'Hyderabad',
      state: 'Telangana',
      location: { type: 'Point', coordinates: [78.498, 17.375] },
      estimatedAffectedPopulation: 650,
      requiredFoodQuantityKg: 300,
      requiredMealPackets: 750,
      collectedFoodQuantityKg: 80,
      distributedFoodQuantityKg: 50,
      emergencyContactName: 'Dr. Vikram Verma',
      emergencyContactPhone: '+91-9000000006',
      priorityLevel: 'Critical',
      verificationStatus: 'VERIFIED',
      verifiedBy: adminUser._id,
      status: 'Active',
      isDemoData: true,
    });

    await EmergencyRequest.create({
      disaster: disaster._id,
      requestedBy: ngoUser._id,
      ngo: ngo._id,
      title: 'Evening Meal Packets for Chaderghat School Shelter',
      description: 'Need cooked vegetarian meal packets and drinking water cartons for displaced families.',
      requiredMealPackets: 250,
      requiredFoodQuantityKg: 100,
      fulfilledQuantityKg: 25,
      deliveryAddress: 'Govt High School Relief Camp, Chaderghat, Hyderabad',
      location: { type: 'Point', coordinates: [78.495, 17.373] },
      contactPhone: '+91-9000000004',
      priorityLevel: 'Critical',
      status: 'In Progress',
      isDemoData: true,
    });

    await Notification.create({
      recipient: ngoUser._id,
      type: 'NEW_DONATION',
      title: 'Demo Data Loaded',
      message: 'Welcome to FoodBridge! Sample donations and emergency camps are ready for demonstration.',
      isDemoData: true,
    });

    console.log('Demo seed completed! Demo credentials (password: Password@123):');
    console.log(' - Admin:       admin@foodbridge.demo');
    console.log(' - Restaurant:  restaurant@foodbridge.demo');
    console.log(' - NGO:         ngo@foodbridge.demo');
    console.log(' - Volunteer:   volunteer@foodbridge.demo');
    console.log(' - Coordinator: coordinator@foodbridge.demo');
}

async function seedDemoData() {
  try {
    await connectDB(process.env.MONGODB_URI);
    console.log('Connected to MongoDB. Clearing previous demo records (isDemoData: true)...');
    await seedDemoRecords();
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Demo seed failed:', err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  seedDemoData();
}

module.exports = { seedDemoRecords };
