const Beneficiary = require('../models/Beneficiary');
const NGO = require('../models/NGO');
const Delivery = require('../models/Delivery');
const { parseCoordinates } = require('../utils/geo');

exports.createBeneficiary = async (req, res, next) => {
  try {
    const ngo = await NGO.findOne({ user: req.user._id });
    if (!ngo) {
      return res.status(404).json({ message: 'NGO profile not found.' });
    }

    const {
      name,
      category,
      hospitalPermissionConfirmed,
      address,
      city,
      state,
      lng,
      lat,
      contactPerson,
      contactPhone,
      estimatedPeople,
      dailyFoodRequirementKg,
    } = req.body;

    if (category === 'Government Hospital' && !(hospitalPermissionConfirmed === true || hospitalPermissionConfirmed === 'true')) {
      return res.status(400).json({
        message: 'Government Hospital beneficiaries require explicit permission confirmation.',
      });
    }

    const coordinates = parseCoordinates(lng, lat, ngo.location?.coordinates || [78.4867, 17.385]);

    const beneficiary = await Beneficiary.create({
      ngo: ngo._id,
      createdBy: req.user._id,
      name,
      category,
      hospitalPermissionConfirmed: Boolean(hospitalPermissionConfirmed),
      address,
      city: city || ngo.city,
      state: state || ngo.state,
      location: { type: 'Point', coordinates },
      contactPerson,
      contactPhone,
      estimatedPeople: Number(estimatedPeople),
      dailyFoodRequirementKg: Number(dailyFoodRequirementKg),
      verificationStatus: category === 'Government Hospital' ? 'VERIFIED' : 'VERIFIED',
    });

    res.status(201).json({
      message: 'Beneficiary registered successfully.',
      beneficiary,
    });
  } catch (err) {
    next(err);
  }
};

exports.getBeneficiaries = async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role === 'NGO') {
      const ngo = await NGO.findOne({ user: req.user._id });
      if (!ngo) return res.json({ beneficiaries: [] });
      filter.ngo = ngo._id;
    }

    const beneficiaries = await Beneficiary.find(filter)
      .populate('ngo', 'ngoName city')
      .sort({ createdAt: -1 })
      .lean();

    const beneficiaryIds = beneficiaries.map((b) => b._id);
    const deliveries = await Delivery.find({ beneficiary: { $in: beneficiaryIds } })
      .populate('donation', 'foodName quantityUnit')
      .sort({ deliveredAt: -1 })
      .limit(100)
      .lean();

    const historyByBeneficiary = new Map();
    for (const del of deliveries) {
      const key = del.beneficiary?.toString();
      if (!key) continue;
      if (!historyByBeneficiary.has(key)) historyByBeneficiary.set(key, []);
      historyByBeneficiary.get(key).push(del);
    }

    const enriched = beneficiaries.map((b) => ({
      ...b,
      distributionRecords: historyByBeneficiary.get(b._id.toString()) || [],
    }));

    res.json({ beneficiaries: enriched });
  } catch (err) {
    next(err);
  }
};

exports.updateBeneficiary = async (req, res, next) => {
  try {
    const beneficiary = await Beneficiary.findById(req.params.id);
    if (!beneficiary) {
      return res.status(404).json({ message: 'Beneficiary not found.' });
    }
    if (req.user.role !== 'ADMIN' && beneficiary.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this beneficiary.' });
    }

    const fields = [
      'name',
      'category',
      'hospitalPermissionConfirmed',
      'address',
      'city',
      'state',
      'contactPerson',
      'contactPhone',
      'estimatedPeople',
      'dailyFoodRequirementKg',
    ];
    for (const f of fields) {
      if (req.body[f] !== undefined) beneficiary[f] = req.body[f];
    }
    if (beneficiary.category === 'Government Hospital' && !beneficiary.hospitalPermissionConfirmed) {
      return res.status(400).json({ message: 'Government Hospital requires explicit permission confirmation.' });
    }
    if (req.body.lng !== undefined && req.body.lat !== undefined) {
      beneficiary.location = {
        type: 'Point',
        coordinates: parseCoordinates(req.body.lng, req.body.lat, beneficiary.location?.coordinates),
      };
    }

    await beneficiary.save();
    res.json({ message: 'Beneficiary updated.', beneficiary });
  } catch (err) {
    next(err);
  }
};

exports.deleteBeneficiary = async (req, res, next) => {
  try {
    const beneficiary = await Beneficiary.findById(req.params.id);
    if (!beneficiary) {
      return res.status(404).json({ message: 'Beneficiary not found.' });
    }
    if (req.user.role !== 'ADMIN' && beneficiary.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this beneficiary.' });
    }
    await beneficiary.deleteOne();
    res.json({ message: 'Beneficiary removed.' });
  } catch (err) {
    next(err);
  }
};
