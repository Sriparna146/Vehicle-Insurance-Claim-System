const express = require('express');
const router = express.Router();
const claimController = require('../controllers/claimController');
const { verifyToken, verifyRole } = require('../middleware/auth');
const { upload } = require('../cloudConfig'); // Import the configured multer instance

// Apply JWT verification to all claim routes
router.use(verifyToken);

// Customer Routes
// We use upload.fields() because we are expecting files across different specific input names
router.post(
    '/', 
    verifyRole('customer'), 
    upload.fields([
        { name: 'rcUpload', maxCount: 1 },
        { name: 'licenseUpload', maxCount: 1 },
        { name: 'insurancePolicyUpload', maxCount: 1 }, // Valid Insurance Purchase Document
        { name: 'damagePhotos', maxCount: 5 } // Allow up to 5 damage images
    ]), 
    claimController.submitClaim
);

router.get('/my-claims', verifyRole('customer'), claimController.getMyClaims);
router.get('/:claimId', verifyRole('customer'), claimController.getClaimById);

module.exports = router;
