const jwt = require('jsonwebtoken');
const ExpressError = require('../utils/ExpressError');

// Middleware to verify the JWT
exports.verifyToken = (req, res, next) => {
    // 1. Extract token from the Authorization header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next(new ExpressError(401, 'Access denied. No authentication token provided.'));
    }

    // Split "Bearer <token>" and grab the token part
    const token = authHeader.split(' ')[1];

    try {
        // 2. Verify token signature and expiration
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // 3. Attach decoded payload (id, role) to the request object
        req.user = decoded;
        
        // 4. Pass control to the next middleware or controller
        next(); 
    } catch (error) {
        return next(new ExpressError(401, 'Invalid or expired token. Please log in again.'));
    }
};

// Middleware to restrict access based on roles
// We use the rest parameter (...allowedRoles) to accept an array of roles, e.g., verifyRole('admin', 'officer')
exports.verifyRole = (...allowedRoles) => {
    return (req, res, next) => {
        // req.user is populated by verifyToken, so verifyRole MUST be called after verifyToken in the route
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return next(new ExpressError(403, 'Forbidden. Your role does not have permission for this action.'));
        }
        next();
    };
};