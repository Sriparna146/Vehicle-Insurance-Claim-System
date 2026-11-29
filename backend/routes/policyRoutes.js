const express = require('express');
const router = express.Router();
const policyController = require('../controllers/policyController');

// This route can be public, or you can protect it if you only want logged-in users to see policies
router.get('/', policyController.getAllPolicies);

module.exports = router;