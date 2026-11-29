const Vehicle = require('../models/Vehicle');
const ExpressError = require('../utils/ExpressError');

exports.addVehicle = async (req, res, next) => {
    try {
        const { registrationNumber, make, model, year, type } = req.body;

        // 1. Check if a vehicle with this registration already exists
        const existingVehicle = await Vehicle.findOne({ registrationNumber });
        if (existingVehicle) {
            return next(new ExpressError(400, 'A vehicle with this registration number is already registered.'));
        }

        // 2. Create the vehicle, securely assigning the owner from the JWT payload
        const newVehicle = await Vehicle.create({
            owner: req.user.id, 
            registrationNumber,
            make,
            model,
            year,
            type
        });

        res.status(201).json({
            success: true,
            vehicle: newVehicle
        });
    } catch (error) {
        next(error);
    }
};

exports.getMyVehicles = async (req, res, next) => {
    try {
        // Fetch only vehicles that belong to the user making the request
        const vehicles = await Vehicle.find({ owner: req.user.id }).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: vehicles.length,
            vehicles
        });
    } catch (error) {
        next(error);
    }
};