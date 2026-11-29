const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { verifyToken, verifyRole } = require('../middleware/auth');

// Protect all admin routes with JWT verification and 'admin' role check
router.use(verifyToken, verifyRole('admin'));

router.get('/claims', adminController.getAllClaims);
router.get('/officers', adminController.getAllOfficers);

router.put('/claims/:claimId/verify-document', adminController.verifyInsuranceDocument);
router.put('/claims/:claimId/assign', adminController.assignOfficer);
router.post('/claims/:claimId/settle', adminController.processSettlement);
router.post('/policies', adminController.createPolicy);

// Secure Staff Provisioning Endpoints
router.get('/staff', adminController.getAllStaff);
router.post('/staff', adminController.provisionStaff);

module.exports = router;
