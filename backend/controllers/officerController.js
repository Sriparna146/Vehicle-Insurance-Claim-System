const Claim = require('../models/Claim');
const ExpressError = require('../utils/ExpressError');
const { notifyAssessmentCompleted } = require('../utils/notificationService');

exports.getAssignedClaims = async (req, res, next) => {
    try {
        // Fetch claims assigned to the logged-in officer
        const claims = await Claim.find({ assignedOfficer: req.user.id })
            .populate('customer', 'name email phone')
            .populate('vehicle', 'registrationNumber make model')
            .populate('timeline.performedBy', 'name role email')
            .sort({ createdAt: -1 });

        res.status(200).json({ success: true, count: claims.length, claims });
    } catch (error) {
        next(error);
    }
};

exports.submitAssessment = async (req, res, next) => {
    try {
        const { claimId } = req.params;
        const { estimatedAmount, remarks, decision } = req.body;

        const claim = await Claim.findById(claimId);

        if (!claim) {
            return next(new ExpressError(404, 'Claim not found.'));
        }

        // Security Check: Is this officer actually assigned to this claim?
        if (claim.assignedOfficer.toString() !== req.user.id) {
            return next(new ExpressError(403, 'You are not authorized to assess this claim.'));
        }

        // State Machine Check: Prevent re-assessing settled claims
        if (claim.status === 'Settled') {
            return next(new ExpressError(400, 'Cannot modify an already settled claim.'));
        }

        // Update the assessment sub-document
        claim.assessment = {
            estimatedAmount,
            remarks,
            decision,
            assessedAt: Date.now()
        };

        // Update the overall claim status based on the officer's decision
        const newStatus = decision === 'Approved' ? 'Approved' : 'Rejected';
        claim.status = newStatus;

        // Append to chronological timeline ledger
        claim.timeline.push({
            status: newStatus,
            action: decision === 'Approved' ? 'Claim Approved by Officer' : 'Claim Rejected by Officer',
            performedBy: req.user.id,
            performedByRole: 'officer',
            notes: decision === 'Approved'
                ? `Officer approved estimate of ₹${Number(estimatedAmount).toLocaleString('en-IN')}. Assessment notes: ${remarks}`
                : `Officer rejected claim assessment. Reason/notes: ${remarks}`,
            timestamp: new Date()
        });

        await claim.save();

        const populatedClaim = await Claim.findById(claimId)
            .populate('customer', 'name email phone address')
            .populate('vehicle', 'registrationNumber make model year type')
            .populate('policy', 'policyName coverageAmount')
            .populate('assignedOfficer', 'name email')
            .populate('timeline.performedBy', 'name role email');

        // Trigger notification and decision email to customer
        notifyAssessmentCompleted({
            claim: populatedClaim,
            officer: populatedClaim.assignedOfficer,
            customer: populatedClaim.customer,
            decision,
            estimatedAmount,
            remarks
        });

        res.status(200).json({ success: true, claim: populatedClaim });
    } catch (error) {
        next(error);
    }
};

exports.getClaimById = async (req, res, next) => {
    try {
        // We query by BOTH claimId and assignedOfficer to strictly prevent IDOR
        const claim = await Claim.findOne({ 
            _id: req.params.claimId, 
            assignedOfficer: req.user.id 
        })
        .populate('customer', 'name email phone address')
        .populate('vehicle', 'registrationNumber make model year type')
        .populate('policy', 'policyName coverageAmount')
        .populate('assignedOfficer', 'name email')
        .populate('timeline.performedBy', 'name role email');

        if (!claim) {
            return next(new ExpressError(404, 'Claim not found or you are not authorized to view it.'));
        }

        res.status(200).json({ success: true, claim });
    } catch (error) {
        next(error);
    }
};
