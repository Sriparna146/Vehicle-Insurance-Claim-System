const mongoose = require('mongoose');

const settlementSchema = new mongoose.Schema({
    claim: { type: mongoose.Schema.Types.ObjectId, ref: 'Claim', required: true, unique: true },
    authorizedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // Admin
    
    authorizedAmount: { type: Number, required: true },
    customerBankDetails: {
        accountNumber: { type: String, required: true },
        ifscCode: { type: String, required: true }
    },
    
    status: { 
        type: String, 
        enum: ['Pending Payout', 'Processed'], 
        default: 'Pending Payout' 
    }
}, { timestamps: true });

module.exports = mongoose.model('Settlement', settlementSchema);