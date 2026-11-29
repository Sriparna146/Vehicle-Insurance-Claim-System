const User = require('../models/User');
const jwt = require('jsonwebtoken');
const ExpressError = require('../utils/ExpressError');

// Helper function to generate JWT
const signToken = (id, role) => {
    return jwt.sign({ id, role }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN
    });
};

/**
 * Public User Registration
 * SECURITY POLICY: Public registration is strictly restricted to 'customer'.
 * Any 'role' field passed in req.body is strictly ignored and hardcoded to 'customer'
 * to prevent Broken Access Control / Privilege Escalation.
 */
exports.register = async (req, res, next) => {
    try {
        const { name, email, password, phone, address } = req.body;

        if (!name || !email || !password || !phone) {
            return next(new ExpressError(400, 'Please provide name, email, password, and phone number.'));
        }

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return next(new ExpressError(400, 'Email is already registered.'));
        }

        // Enforce least privilege: public registration is strictly for customers
        const user = await User.create({
            name, 
            email, 
            password, 
            role: 'customer', 
            phone, 
            address: address || ''
        });

        // Generate token
        const token = signToken(user._id, user.role);

        // Remove password from output
        user.password = undefined;

        res.status(201).json({
            success: true,
            token,
            user
        });
    } catch (error) {
        next(error);
    }
};

exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return next(new ExpressError(400, 'Please provide email and password.'));
        }

        // Find user and explicitly select the password field
        const user = await User.findOne({ email });
        
        if (!user || !(await user.comparePassword(password))) {
            return next(new ExpressError(401, 'Invalid email or password.'));
        }

        const token = signToken(user._id, user.role);
        user.password = undefined; // Don't send the hash to the client

        res.status(200).json({
            success: true,
            token,
            user
        });
    } catch (error) {
        next(error);
    }
};
