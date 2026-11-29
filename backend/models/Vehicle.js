const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema({
    owner: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    registrationNumber: { 
        type: String, 
        required: true, 
        unique: true, 
        uppercase: true,
        trim: true
    },
    make: { type: String, required: true },   // e.g., Honda, Tata
    model: { type: String, required: true },  // e.g., Civic, Nexon
    year: { type: Number, required: true },
    type: { 
        type: String, 
        enum: ['2-Wheeler', '4-Wheeler', 'Commercial'], 
        required: true 
    }
}, { timestamps: true });

module.exports = mongoose.model('Vehicle', vehicleSchema);