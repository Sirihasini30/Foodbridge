process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_foodbridge';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { Server } = require('socket.io');

const { connectDB } = require('../config/db');
const { createApp } = require('../app');
const { setupSockets } = require('../sockets');
const User = require('../models/User');

let mongod;
let server;
let baseUrl;

const state = {};

async function apiReq(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

test.before(async () => {
  mongod = await MongoMemoryServer.create();
  await connectDB(mongod.getUri());

  const app = createApp();
  server = http.createServer(app);
  const io = new Server(server);
  app.set('io', io);
  setupSockets(io);

  await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}/api`;
      resolve();
    });
  });

  // Create Admin directly in DB (public registration rejects ADMIN role)
  await User.create({
    fullName: 'Test Admin',
    email: 'admin@test.org',
    password: 'Password@123',
    phone: '9000000000',
    role: 'ADMIN',
    address: 'HQ',
    city: 'Hyderabad',
    state: 'Telangana',
    isVerified: true,
    verificationStatus: 'APPROVED',
  });
});

test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

test('1. Health check and public role security enforcement', async () => {
  const health = await apiReq('/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.status, 'ok');

  // Cannot self-register as ADMIN
  const adminAttempt = await apiReq('/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Fake Admin',
      email: 'fakeadmin@test.org',
      password: 'Password@123',
      phone: '9111111111',
      role: 'ADMIN',
      address: 'Road 1',
      city: 'Hyderabad',
      state: 'Telangana',
    },
  });
  assert.equal(adminAttempt.status, 400);
});

test('2. Multi-role registration, duplicate email guard, and Admin verification', async () => {
  const restReg = await apiReq('/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Chef Rao',
      email: 'chef@test.org',
      password: 'Password@123',
      phone: '9000000002',
      role: 'RESTAURANT',
      address: 'Jubilee Hills',
      city: 'Hyderabad',
      state: 'Telangana',
      lat: 17.4319,
      lng: 78.4071,
      restaurantName: 'Green Leaf Kitchen',
      restaurantType: 'Restaurant',
    },
  });
  assert.equal(restReg.status, 201);
  assert.equal(restReg.data.user.isVerified, false);
  state.restaurantToken = restReg.data.token;
  state.restaurantUserId = restReg.data.user._id;

  // Duplicate email blocked
  const dup = await apiReq('/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Chef Dup',
      email: 'chef@test.org',
      password: 'Password@123',
      phone: '9000000002',
      role: 'RESTAURANT',
      address: 'Jubilee Hills',
      city: 'Hyderabad',
      state: 'Telangana',
      restaurantName: 'Dup',
    },
  });
  assert.equal(dup.status, 409);

  // Register NGO, Volunteer, Disaster Coordinator
  const ngoReg = await apiReq('/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Ananya NGO',
      email: 'ngo@test.org',
      password: 'Password@123',
      phone: '9000000004',
      role: 'NGO',
      address: 'Ameerpet',
      city: 'Hyderabad',
      state: 'Telangana',
      lat: 17.4375,
      lng: 78.4487,
      ngoName: 'HopeHands NGO',
      registrationNumber: 'REG-2026-01',
    },
  });
  assert.equal(ngoReg.status, 201);
  state.ngoToken = ngoReg.data.token;
  state.ngoUserId = ngoReg.data.user._id;

  const volReg = await apiReq('/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Karthik Vol',
      email: 'vol@test.org',
      password: 'Password@123',
      phone: '9000000005',
      role: 'VOLUNTEER',
      address: 'Begumpet',
      city: 'Hyderabad',
      state: 'Telangana',
      areaOfOperation: 'Central Hyderabad',
      vehicleType: 'Van',
    },
  });
  assert.equal(volReg.status, 201);
  state.volToken = volReg.data.token;

  const coordReg = await apiReq('/auth/register', {
    method: 'POST',
    body: {
      fullName: 'Dr Vikram',
      email: 'coord@test.org',
      password: 'Password@123',
      phone: '9000000006',
      role: 'DISASTER_COORDINATOR',
      address: 'Secunderabad',
      city: 'Hyderabad',
      state: 'Telangana',
      coordinatorOrganization: 'State Relief Force',
      authorizationDetails: 'AUTH-99',
    },
  });
  assert.equal(coordReg.status, 201);
  state.coordToken = coordReg.data.token;
  state.coordUserId = coordReg.data.user._id;

  // Unverified restaurant cannot create donation
  const unverifiedAttempt = await apiReq('/donations', {
    method: 'POST',
    token: state.restaurantToken,
    body: {
      foodName: 'Test Meal',
      description: 'Desc',
      foodCategory: 'Cooked Meals',
      dietaryType: 'Vegetarian',
      quantity: 10,
      quantityUnit: 'kg',
      estimatedMeals: 25,
      preparationTime: new Date(Date.now() - 30 * 60 * 1000),
      storageMethod: 'Hot-Held (>60C)',
      safeCollectionDeadline: new Date(Date.now() + 2 * 60 * 60 * 1000),
      safetyAcknowledged: true,
      pickupAddress: 'Addr',
      city: 'Hyderabad',
    },
  });
  assert.equal(unverifiedAttempt.status, 403);

  // Login as Admin and verify Restaurant, NGO, and Disaster Coordinator
  const adminLogin = await apiReq('/auth/login', {
    method: 'POST',
    body: { email: 'admin@test.org', password: 'Password@123' },
  });
  assert.equal(adminLogin.status, 200);
  state.adminToken = adminLogin.data.token;

  for (const uid of [state.restaurantUserId, state.ngoUserId, state.coordUserId]) {
    const verifyRes = await apiReq(`/admin/users/${uid}/verify`, {
      method: 'PATCH',
      token: state.adminToken,
      body: { status: 'APPROVED' },
    });
    assert.equal(verifyRes.status, 200);
  }
});

test('3. Food safety rules, donation creation, partial NGO request, and over-claim protection', async () => {
  // Unsafe room-temp cooked meal (> 4h window) should fail
  const unsafe = await apiReq('/donations', {
    method: 'POST',
    token: state.restaurantToken,
    body: {
      foodName: 'Unsafe Rice',
      description: 'Left out too long',
      foodCategory: 'Cooked Meals',
      dietaryType: 'Vegetarian',
      quantity: 10,
      quantityUnit: 'kg',
      estimatedMeals: 25,
      preparationTime: new Date(Date.now() - 3 * 60 * 60 * 1000),
      storageMethod: 'Room Temperature (Dry)',
      safeCollectionDeadline: new Date(Date.now() + 3 * 60 * 60 * 1000),
      safetyAcknowledged: true,
      pickupAddress: 'Jubilee Hills',
      city: 'Hyderabad',
    },
  });
  assert.equal(unsafe.status, 400);

  // Valid donation
  const validDon = await apiReq('/donations', {
    method: 'POST',
    token: state.restaurantToken,
    body: {
      foodName: 'Veg Pulao Trays',
      description: 'Hot-held fresh surplus',
      foodCategory: 'Cooked Meals',
      dietaryType: 'Vegetarian',
      quantity: 20,
      quantityUnit: 'kg',
      estimatedMeals: 50,
      preparationTime: new Date(Date.now() - 30 * 60 * 1000),
      storageMethod: 'Hot-Held (>60C)',
      safeCollectionDeadline: new Date(Date.now() + 3 * 60 * 60 * 1000),
      safetyAcknowledged: true,
      pickupAddress: 'Jubilee Hills',
      city: 'Hyderabad',
      lat: 17.4319,
      lng: 78.4071,
    },
  });
  assert.equal(validDon.status, 201);
  state.donationId = validDon.data.donation._id;

  // NGO nearby discovery with coords returns distanceKm
  const browse = await apiReq('/donations?lat=17.4375&lng=78.4487&sortBy=distance');
  assert.equal(browse.status, 200);
  assert.equal(browse.data.donations.length, 1);
  assert.ok(typeof browse.data.donations[0].distanceKm === 'number');

  // Beneficiary: Govt Hospital without permission must be rejected
  const badHosp = await apiReq('/beneficiaries', {
    method: 'POST',
    token: state.ngoToken,
    body: {
      name: 'District Hospital',
      category: 'Government Hospital',
      hospitalPermissionConfirmed: false,
      address: 'Koti',
      city: 'Hyderabad',
      state: 'Telangana',
      contactPerson: 'Dr A',
      contactPhone: '9888888888',
      estimatedPeople: 100,
      dailyFoodRequirementKg: 40,
    },
  });
  assert.equal(badHosp.status, 400);

  // Valid beneficiary
  const benRes = await apiReq('/beneficiaries', {
    method: 'POST',
    token: state.ngoToken,
    body: {
      name: 'Sneha Orphanage',
      category: 'Orphanage',
      address: 'SR Nagar',
      city: 'Hyderabad',
      state: 'Telangana',
      contactPerson: 'Lakshmi',
      contactPhone: '9777777777',
      estimatedPeople: 60,
      dailyFoodRequirementKg: 25,
    },
  });
  assert.equal(benRes.status, 201);
  state.beneficiaryId = benRes.data.beneficiary._id;

  // Partial NGO food request (8 out of 20 kg)
  const reqRes = await apiReq('/requests', {
    method: 'POST',
    token: state.ngoToken,
    body: {
      donationId: state.donationId,
      requestedQuantity: 8,
      numberOfBeneficiaries: 20,
      beneficiaryId: state.beneficiaryId,
      requiredDeliveryTime: new Date(Date.now() + 2 * 60 * 60 * 1000),
    },
  });
  assert.equal(reqRes.status, 201);
  assert.equal(reqRes.data.remainingAvailableQuantity, 12);
  state.foodRequestId = reqRes.data.foodRequest._id;

  // Over-claim (>12 remaining) must fail with 409
  const overClaim = await apiReq('/requests', {
    method: 'POST',
    token: state.ngoToken,
    body: {
      donationId: state.donationId,
      requestedQuantity: 15,
      numberOfBeneficiaries: 30,
      beneficiaryId: state.beneficiaryId,
      requiredDeliveryTime: new Date(Date.now() + 2 * 60 * 60 * 1000),
    },
  });
  assert.equal(overClaim.status, 409);
});

test('4. Approval, QR generation, volunteer pickup/delivery, duplicate QR guard, and review', async () => {
  const approve = await apiReq(`/requests/${state.foodRequestId}/respond`, {
    method: 'PATCH',
    token: state.restaurantToken,
    body: { action: 'approve' },
  });
  assert.equal(approve.status, 200);
  assert.ok(approve.data.pickup.qrToken.startsWith('FBQR-'));
  state.pickupId = approve.data.pickup._id;
  state.qrToken = approve.data.pickup.qrToken;

  // Volunteer claims open pickup
  const claim = await apiReq(`/tracking/volunteer/accept/${state.pickupId}`, {
    method: 'POST',
    token: state.volToken,
  });
  assert.equal(claim.status, 200);

  // Volunteer enables live location sharing & sends coords
  const loc = await apiReq(`/tracking/${state.pickupId}/location`, {
    method: 'POST',
    token: state.volToken,
    body: { lat: 17.435, lng: 78.42, locationSharingEnabled: true },
  });
  assert.equal(loc.status, 200);

  // QR pickup verification
  const qrPickup = await apiReq('/tracking/verify-qr', {
    method: 'POST',
    token: state.volToken,
    body: { rawQrData: state.qrToken, phase: 'pickup' },
  });
  assert.equal(qrPickup.status, 200);
  assert.equal(qrPickup.data.pickup.status, 'Food Picked Up');

  // Duplicate QR pickup verification blocked
  const dupQr = await apiReq('/tracking/verify-qr', {
    method: 'POST',
    token: state.volToken,
    body: { rawQrData: state.qrToken, phase: 'pickup' },
  });
  assert.equal(dupQr.status, 409);

  // QR delivery verification
  const qrDel = await apiReq('/tracking/verify-qr', {
    method: 'POST',
    token: state.volToken,
    body: { rawQrData: state.qrToken, phase: 'delivery' },
  });
  assert.equal(qrDel.status, 200);
  assert.equal(qrDel.data.pickup.status, 'Successfully Delivered');

  // NGO submits review; duplicate blocked
  const rev = await apiReq('/reviews', {
    method: 'POST',
    token: state.ngoToken,
    body: { foodRequestId: state.foodRequestId, rating: 5, foodQualityRating: 5, comment: 'Fresh and timely!' },
  });
  assert.equal(rev.status, 201);

  const dupRev = await apiReq('/reviews', {
    method: 'POST',
    token: state.ngoToken,
    body: { foodRequestId: state.foodRequestId, rating: 4 },
  });
  assert.equal(dupRev.status, 409);
});

test('5. Disaster relief, chatbot DB context, notifications, analytics, and audit logs', async () => {
  const dis = await apiReq('/disasters', {
    method: 'POST',
    token: state.coordToken,
    body: {
      disasterName: 'River Flood Emergency',
      disasterType: 'Flood',
      affectedLocation: 'East Colony',
      city: 'Hyderabad',
      state: 'Telangana',
      estimatedAffectedPopulation: 400,
      requiredFoodQuantityKg: 200,
      requiredMealPackets: 500,
      emergencyContactName: 'Dr Vikram',
      emergencyContactPhone: '9000000006',
      priorityLevel: 'Critical',
    },
  });
  assert.equal(dis.status, 201);
  state.disasterId = dis.data.disaster._id;

  const er = await apiReq('/disasters/requests', {
    method: 'POST',
    token: state.ngoToken,
    body: {
      disasterId: state.disasterId,
      title: 'Camp A Dinner',
      description: 'Need 200 meal packets',
      requiredMealPackets: 200,
      requiredFoodQuantityKg: 80,
      deliveryAddress: 'Camp A School',
      contactPhone: '9000000004',
    },
  });
  assert.equal(er.status, 201);

  const contrib = await apiReq(`/disasters/requests/${er.data.emergencyRequest._id}/contribute`, {
    method: 'POST',
    token: state.restaurantToken,
    body: { quantityKg: 40, mealPackets: 100 },
  });
  assert.equal(contrib.status, 200);
  assert.equal(contrib.data.emergencyRequest.fulfilledQuantityKg, 40);

  // Chatbot handles missing Gemini key transparently while returning authorized DB data
  const chat = await apiReq('/chatbot/message', {
    method: 'POST',
    token: state.ngoToken,
    body: { message: 'Show active emergency food requests', language: 'en' },
  });
  assert.equal(chat.status, 200);
  assert.equal(chat.data.intent, 'active_emergencies');
  assert.ok(chat.data.reply.includes('River Flood Emergency'));

  // Analytics & Admin Audit Logs
  const analytics = await apiReq('/analytics/overview');
  assert.equal(analytics.status, 200);
  assert.ok(analytics.data.analytics.totalDonations >= 1);
  assert.equal(analytics.data.analytics.assumptions.isEstimate, true);

  const adminOps = await apiReq('/admin/operations', { token: state.adminToken });
  assert.equal(adminOps.status, 200);
  assert.ok(adminOps.data.auditLogs.length >= 3);
});
