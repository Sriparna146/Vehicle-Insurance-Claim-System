const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
    settlement: { type: mongoose.Schema.Types.ObjectId, ref: 'Settlement', required: true },
    claim: { type: mongoose.Schema.Types.ObjectId, ref: 'Claim', required: true },
    
    amountPaid: { type: Number, required: true },
    transactionReference: { type: String, required: true, unique: true }, // E.g., Bank Txn ID
    paymentDate: { type: Date, default: Date.now },
    
    status: { 
        type: String, 
        enum: ['Success', 'Failed'], 
        default: 'Success' 
    }
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);