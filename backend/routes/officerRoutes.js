const express = require('express');
const router = express.Router();
const officerController = require('../controllers/officerController');
const { verifyToken, verifyRole } = require('../middleware/auth');

router.use(verifyToken, verifyRole('officer'));

router.get('/claims', officerController.getAssignedClaims);
router.put('/claims/:claimId/assess', officerController.submitAssessment);

router.get('/claims/:claimId', officerController.getClaimById);

module.exports = router;