const express = require('express');
const router = express.Router();
const benCtrl = require('../controllers/beneficiaryController');
const { protect, authorize, requireVerified } = require('../middleware/auth');

router.get('/', protect, authorize('NGO', 'ADMIN'), benCtrl.getBeneficiaries);
router.post('/', protect, authorize('NGO'), requireVerified, benCtrl.createBeneficiary);
router.put('/:id', protect, authorize('NGO', 'ADMIN'), benCtrl.updateBeneficiary);
router.delete('/:id', protect, authorize('NGO', 'ADMIN'), benCtrl.deleteBeneficiary);

module.exports = router;
