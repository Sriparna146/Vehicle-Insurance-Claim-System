const Claim = require('../models/Claim');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const ExpressError = require('../utils/ExpressError');
const { notifyClaimSubmitted } = require('../utils/notificationService');
const { evaluateFraudRisk } = require('../utils/fraudDetectionEngine');

exports.submitClaim = async (req, res, next) => {
    try {
        const { vehicle, policy, incidentDate, insurancePurchaseDate, reason, description, claimAmount, hotspotMappings } = req.body;

        // 1. Verify all required files were intercepted by Multer
        if (!req.files || !req.files['rcUpload'] || !req.files['licenseUpload'] || !req.files['insurancePolicyUpload'] || !req.files['damagePhotos']) {
            return next(new ExpressError(400, 'All documents (RC, Driving License, Insurance Purchase Document, and at least one Damage Photo) are required.'));
        }

        // 2. Extract the secure Cloudinary URLs
        const rcUploadUrl = req.files['rcUpload'][0].path;
        const licenseUploadUrl = req.files['licenseUpload'][0].path;
        const insurancePolicyUploadUrl = req.files['insurancePolicyUpload'][0].path;
        const damagePhotosUrls = req.files['damagePhotos'].map(file => file.path);

        // 3. Process Interactive 3D Vehicle Damage Hotspots
        let parsedHotspots = [];
        if (hotspotMappings) {
            try {
                const raw = typeof hotspotMappings === 'string' ? JSON.parse(hotspotMappings) : hotspotMappings;
                parsedHotspots = raw.map(item => ({
                    zone: item.zone,
                    label: item.label,
                    severity: item.severity || 'Moderate',
                    description: item.description || '',
                    photoUrl: damagePhotosUrls[item.photoIndex] || damagePhotosUrls[0] || ''
                }));
            } catch (e) {
                console.error('Error parsing hotspotMappings:', e.message);
            }
        }

        // Auto-assign default inspection zones based on vehicle type if no manual mapping provided
        if (parsedHotspots.length === 0 && damagePhotosUrls.length > 0) {
            const vehicleDoc = await Vehicle.findById(vehicle);
            const vType = vehicleDoc?.type || '4-Wheeler';

            let defaultZones = [];
            if (vType === '2-Wheeler') {
                defaultZones = [
                    { zone: 'front', label: 'Front Wheel & Fork' },
                    { zone: 'handlebar', label: 'Handlebars & Headlight' },
                    { zone: 'tank', label: 'Fuel Tank' },
                    { zone: 'seat', label: 'Seat & Chassis' },
                    { zone: 'rear', label: 'Rear Wheel & Exhaust' }
                ];
            } else if (vType === 'Commercial') {
                defaultZones = [
                    { zone: 'front', label: 'Front Grille & Bumper' },
                    { zone: 'cab', label: 'Driver Cab & Windshield' },
                    { zone: 'cargo', label: 'Cargo Container Body' },
                    { zone: 'rear', label: 'Rear Loading Door' },
                    { zone: 'wheels', label: 'Heavy Axles & Wheels' }
                ];
            } else {
                defaultZones = [
                    { zone: 'front', label: 'Front Bumper / Hood' },
                    { zone: 'rear', label: 'Rear Bumper / Trunk' },
                    { zone: 'left', label: 'Driver Side Door' },
                    { zone: 'right', label: 'Passenger Side Door' },
                    { zone: 'roof', label: 'Windshield & Roof' }
                ];
            }

            parsedHotspots = damagePhotosUrls.map((url, idx) => ({
                zone: defaultZones[idx % defaultZones.length].zone,
                label: defaultZones[idx % defaultZones.length].label,
                severity: 'Moderate',
                description: `Damage photo ${idx + 1}`,
                photoUrl: url
            }));
        }

        // 4. Run Intelligent Fraud Detection & Risk Scoring Engine
        const fraudAnalysis = await evaluateFraudRisk({
            customerId: req.user.id,
            vehicleId: vehicle,
            policyId: policy,
            claimAmount,
            incidentDate,
            insurancePurchaseDate
        });

        // 5. Save the claim to MongoDB
        const newClaim = await Claim.create({
            customer: req.user.id,
            vehicle,
            policy,
            incidentDate,
            insurancePurchaseDate: insurancePurchaseDate || incidentDate,
            reason: reason || 'Road Accidents',
            description,
            claimAmount,
            documents: {
                rcUpload: rcUploadUrl,
                licenseUpload: licenseUploadUrl,
                insurancePolicyUpload: insurancePolicyUploadUrl,
                damagePhotos: damagePhotosUrls
            },
            policyVerification: {
                status: 'Pending',
                remarks: 'Awaiting Administrator document verification.'
            },
            status: 'Submitted',
            timeline: [
                {
                    status: 'Submitted',
                    action: 'Claim Submitted',
                    performedBy: req.user.id,
                    performedByRole: req.user.role || 'customer',
                    notes: fraudAnalysis.isSuspicious
                        ? `Claim submitted. Automated Risk Score: ${fraudAnalysis.riskScore}% (${fraudAnalysis.riskLevel} Risk - Auto-flagged for detailed assessment). Awaiting Admin policy document audit.`
                        : 'Claim submitted with RC, License, Insurance Purchase Document, and Damage Photos. Awaiting Admin document audit.',
                    timestamp: new Date()
                }
            ],
            fraudCheck: fraudAnalysis,
            damageHotspots: parsedHotspots
        });

        // 6. Trigger automated notification & confirmation email to customer
        const customer = await User.findById(req.user.id);
        if (customer) {
            notifyClaimSubmitted({ claim: newClaim, customer });
        }

        res.status(201).json({
            success: true,
            claim: newClaim
        });
    } catch (error) {
        next(error);
    }
};

// Customer claims list with timeline population
exports.getMyClaims = async (req, res, next) => {
    try {
        const claims = await Claim.find({ customer: req.user.id })
            .populate('vehicle')
            .populate('policy')
            .populate('assignedOfficer', 'name email phone')
            .populate('timeline.performedBy', 'name role email')
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: claims.length,
            claims
        });
    } catch (error) {
        next(error);
    }
};

// Customer detailed claim lookup (including full timeline)
exports.getClaimById = async (req, res, next) => {
    try {
        const claim = await Claim.findOne({ _id: req.params.claimId, customer: req.user.id })
            .populate('vehicle')
            .populate('policy')
            .populate('assignedOfficer', 'name email phone')
            .populate('timeline.performedBy', 'name role email');

        if (!claim) {
            return next(new ExpressError(404, 'Claim not found.'));
        }

        res.status(200).json({
            success: true,
            claim
        });
    } catch (error) {
        next(error);
    }
};
