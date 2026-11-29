require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const ExpressError = require('./utils/ExpressError');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors()); // Allow frontend to talk to backend
app.use(express.json()); // Parse incoming JSON payloads
app.use(express.urlencoded({ extended: true })); // Parse form data

// Database Connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ MongoDB Connected Successfully'))
    .catch(err => {
        console.error('❌ MongoDB Connection Error:', err.message);
        process.exit(1); // Kill the server if we can't connect to the DB
    });

const authRoutes = require('./routes/authRoutes');
const vehicleRoutes = require('./routes/vehicleRoutes');
const policyRoutes = require('./routes/policyRoutes');
const claimRoutes = require('./routes/claimRoutes');
const officerRoutes = require('./routes/officerRoutes');
const adminRoutes = require('./routes/adminRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

// Mount Routers
app.use('/api/auth', authRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/policies', policyRoutes);
app.use('/api/claims', claimRoutes);
app.use('/api/officer', officerRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);

// Basic Health Check Route
app.get('/', (req, res) => {
    res.json({ message: 'Vehicle Insurance API is running' });
});

// 404 Handler for undefined routes
app.use((req, res, next) => {
    next(new ExpressError(404, 'API Endpoint Not Found'));
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error("🔥 BACKEND CRASH LOG:", err);
    const { statusCode = 500, message = 'Something went wrong!' } = err;
    
    // Mentor note: In production, we wouldn't send the raw error stack to the client
    // because it reveals our file system structure to potential attackers.
    res.status(statusCode).json({
        success: false,
        error: message
    });
});

app.listen(PORT, () => {
    console.log(`🚀 Server listening on port ${PORT}`);
});
