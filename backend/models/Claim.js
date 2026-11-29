const mongoose = require('mongoose');

const claimSchema = new mongoose.Schema({
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
    policy: { type: mongoose.Schema.Types.ObjectId, ref: 'Policy', required: true },
    
    // Assigned by Admin for assessment
    assignedOfficer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    
    reason: {
        type: String,
        enum: [
            'Road Accidents',
            'Natural Disasters',
            'Fire Accidents',
            'Vehicle Theft',
            'Vandalism or Malicious Damage',
            'Accidental External Damage',
            'Animal Collision / Impact',
            'Third-Party Property Damage',
            'Other / Unforeseen Incident'
        ],
        default: 'Road Accidents',
        required: true
    },

    insurancePurchaseDate: { type: Date, required: true },
    incidentDate: { type: Date, required: true },
    description: { type: String, required: true },
    claimAmount: { type: Number, required: true },
    
    // Cloudinary URLs for uploaded documents
    documents: {
        rcUpload: { type: String, required: true },
        licenseUpload: { type: String, required: true },
        insurancePolicyUpload: { type: String, required: true }, // Valid Insurance Purchase Document
        damagePhotos: [{ type: String }] // Array of URLs
    },

    // Administrative Verification of Insurance Purchase Document
    policyVerification: {
        status: {
            type: String,
            enum: ['Pending', 'Verified', 'Rejected'],
            default: 'Pending'
        },
        verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
        verifiedAt: { type: Date, default: null },
        remarks: { type: String, default: 'Awaiting Admin document verification' }
    },
    
    status: {
        type: String,
        enum: ['Submitted', 'Under Review', 'Assessment Completed', 'Approved', 'Rejected', 'Settled'],
        default: 'Submitted'
    },
    
    // Officer's assessment
    assessment: {
        estimatedAmount: { type: Number, default: 0 },
        remarks: { type: String },
        decision: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
        assessedAt: { type: Date }
    },

    // Chronological Activity Timeline Ledger
    timeline: [
        {
            status: {
                type: String,
                enum: ['Submitted', 'Under Review', 'Assessment Completed', 'Approved', 'Rejected', 'Settled'],
                required: true
            },
            action: { type: String, required: true },
            performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
            performedByRole: { type: String, enum: ['customer', 'officer', 'admin', 'system'] },
            notes: { type: String },
            timestamp: { type: Date, default: Date.now }
        }
    ],

    // Intelligent Fraud Detection Subdocument
    fraudCheck: {
        riskScore: { type: Number, default: 0 },
        riskLevel: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Low' },
        isSuspicious: { type: Boolean, default: false },
        flaggedRules: [
            {
                rule: { type: String, required: true },
                score: { type: Number, required: true },
                description: { type: String, required: true }
            }
        ],
        analyzedAt: { type: Date, default: Date.now }
    },

    // Interactive 3D Vehicle Inspection Hotspots (supports 2-Wheeler, 4-Wheeler, Commercial)
    damageHotspots: [
        {
            zone: {
                type: String,
                enum: [
                    'front', 'rear', 'left', 'right', 'roof', 'wheels',
                    'handlebar', 'tank', 'seat', 'cab', 'cargo'
                ],
                required: true
            },
            label: { type: String, required: true },
            photoUrl: { type: String, required: true },
            severity: { type: String, enum: ['Minor', 'Moderate', 'Severe'], default: 'Moderate' },
            description: { type: String }
        }
    ]
}, { timestamps: true });

module.exports = mongoose.model('Claim', claimSchema);
