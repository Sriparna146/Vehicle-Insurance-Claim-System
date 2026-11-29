const Policy = require('../models/Policy');
const ExpressError = require('../utils/ExpressError');

exports.getAllPolicies = async (req, res, next) => {
    try {
        // Fetch all active policies
        const policies = await Policy.find({ isActive: true });
        
        res.status(200).json({
            success: true,
            count: policies.length,
            policies
        });
    } catch (error) {
        next(error);
    }
};