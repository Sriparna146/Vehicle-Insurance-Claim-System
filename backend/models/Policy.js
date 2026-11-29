const mongoose = require('mongoose');

const policySchema = new mongoose.Schema({
    policyName: { type: String, required: true },
    type: { 
        type: String, 
        enum: ['Comprehensive', 'Third-Party', 'Zero-Depreciation'], 
        required: true 
    },
    coverageAmount: { type: Number, required: true },
    premium: { type: Number, required: true },
    termYears: { type: Number, default: 1, required: true },
    isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Policy', policySchema);