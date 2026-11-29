const express = require('express');
const router = express.Router();
const vehicleController = require('../controllers/vehicleController');
const { verifyToken, verifyRole } = require('../middleware/auth');

// Apply verifyToken to all routes in this file automatically
router.use(verifyToken); 

// Only customers should be able to add and view their own personal vehicles
router.post('/', verifyRole('customer'), vehicleController.addVehicle);
router.get('/', verifyRole('customer'), vehicleController.getMyVehicles);

module.exports = router;