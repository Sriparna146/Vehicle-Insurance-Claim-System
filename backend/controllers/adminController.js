const Claim = require('../models/Claim');
const Policy = require('../models/Policy');
const User = require('../models/User');
const Settlement = require('../models/Settlement');
const Payment = require('../models/Payment');
const ExpressError = require('../utils/ExpressError');
const { 
    notifyOfficerAssigned, 
    notifySettlementProcessed,
    notifyDocumentVerified,
    notifyDocumentRejected
} = require('../utils/notificationService');

// Get all claims across the entire system
exports.getAllClaims = async (req, res, next) => {
    try {
        const claims = await Claim.find()
            .populate('customer', 'name email phone')
            .populate('vehicle', 'registrationNumber make model')
            .populate('assignedOfficer', 'name email')
            .populate('timeline.performedBy', 'name role email')
            .sort({ createdAt: -1 });
        
        res.status(200).json({ success: true, claims });
    } catch (error) {
        next(error);
    }
};

// Get a list of users who have the 'officer' role
exports.getAllOfficers = async (req, res, next) => {
    try {
        const officers = await User.find({ role: 'officer' }).select('name email _id');
        res.status(200).json({ success: true, officers });
    } catch (error) {
        next(error);
    }
};

exports.assignOfficer = async (req, res, next) => {
    try {
        const { claimId } = req.params;
        const { officerId } = req.body;

        // Verify the assigned user is actually an officer
        const officer = await User.findById(officerId);
        if (!officer || officer.role !== 'officer') {
            return next(new ExpressError(400, 'Invalid officer selected.'));
        }

        const claim = await Claim.findById(claimId);
        if (!claim) return next(new ExpressError(404, 'Claim not found.'));

        // Gatekeeper Check: Rejecting assignment to an already rejected claim
        if (claim.status === 'Rejected') {
            return next(new ExpressError(400, 'Cannot assign an assessment officer to a rejected claim.'));
        }

        // Gatekeeper Check: Insurance purchase document MUST be verified by Admin first!
        if (claim.policyVerification?.status !== 'Verified') {
            return next(new ExpressError(400, 'Insurance purchase document must be verified and passed by an Administrator before assigning an officer.'));
        }

        claim.assignedOfficer = officerId;
        claim.status = 'Under Review'; // Push state forward

        // Append to chronological timeline ledger
        claim.timeline.push({
            status: 'Under Review',
            action: 'Officer Assigned',
            performedBy: req.user.id,
            performedByRole: 'admin',
            notes: `Claim assigned to inspection officer: ${officer.name} (${officer.email}).`,
            timestamp: new Date()
        });

        await claim.save();

        const populatedClaim = await Claim.findById(claimId)
            .populate('customer', 'name email phone')
            .populate('vehicle', 'registrationNumber make model')
            .populate('assignedOfficer', 'name email')
            .populate('timeline.performedBy', 'name role email');

        // Trigger notifications & emails for officer and customer
        notifyOfficerAssigned({
            claim: populatedClaim,
            officer,
            customer: populatedClaim.customer,
            vehicleReg: populatedClaim.vehicle?.registrationNumber
        });

        res.status(200).json({ success: true, claim: populatedClaim });
    } catch (error) {
        next(error);
    }
};

/**
 * VERIFY INSURANCE PURCHASE DOCUMENT (Admin Only)
 * Admin audits the uploaded policy document.
 * If Verified -> Enables surveyor assignment and records milestone in timeline.
 * If Rejected -> Immediately rejects the claim and halts the lifecycle.
 */
exports.verifyInsuranceDocument = async (req, res, next) => {
    try {
        const { claimId } = req.params;
        const { decision, remarks } = req.body; // 'Verified' or 'Rejected'

        if (!decision || !['Verified', 'Rejected'].includes(decision)) {
            return next(new ExpressError(400, 'Decision must be either "Verified" or "Rejected".'));
        }

        const claim = await Claim.findById(claimId)
            .populate('customer', 'name email phone')
            .populate('vehicle', 'registrationNumber make model')
            .populate('assignedOfficer', 'name email');

        if (!claim) return next(new ExpressError(404, 'Claim not found.'));

        // Prevent modifying claims that are already completed or settled
        if (claim.status === 'Settled' || (claim.status === 'Rejected' && claim.policyVerification?.status === 'Rejected')) {
            return next(new ExpressError(400, `Cannot alter verification for claim in ${claim.status} status.`));
        }

        if (decision === 'Verified') {
            claim.policyVerification = {
                status: 'Verified',
                verifiedBy: req.user.id,
                verifiedAt: new Date(),
                remarks: remarks || 'Insurance purchase document verified successfully.'
            };

            // Record verification in the chronological activity timeline
            claim.timeline.push({
                status: claim.status, // stays 'Submitted'
                action: 'Insurance Document Verified',
                performedBy: req.user.id,
                performedByRole: 'admin',
                notes: remarks 
                    ? `Admin verified insurance purchase document: ${remarks}` 
                    : 'Insurance purchase document verified and validated by Administrator. Eligible for surveyor assessment dispatch.',
                timestamp: new Date()
            });

            await claim.save();

            notifyDocumentVerified({ claim, customer: claim.customer, remarks });
        } else {
            // REJECT CLAIM IMMEDIATELY - Does not proceed to officer!
            claim.policyVerification = {
                status: 'Rejected',
                verifiedBy: req.user.id,
                verifiedAt: new Date(),
                remarks: remarks || 'Insurance purchase document verification failed.'
            };
            claim.status = 'Rejected';
            claim.assessment = {
                estimatedAmount: 0,
                remarks: `Claim rejected during Admin document verification: ${remarks || 'Invalid/mismatched insurance purchase document.'}`,
                decision: 'Rejected',
                assessedAt: new Date()
            };

            // Record rejection in the chronological activity timeline
            claim.timeline.push({
                status: 'Rejected',
                action: 'Claim Rejected - Document Verification Failed',
                performedBy: req.user.id,
                performedByRole: 'admin',
                notes: `Claim rejected by Admin. Reason: ${remarks || 'Insurance purchase document verification failed (invalid, expired, or fraudulent documentation).'}.`,
                timestamp: new Date()
            });

            await claim.save();

            notifyDocumentRejected({ claim, customer: claim.customer, remarks });
        }

        const populatedClaim = await Claim.findById(claimId)
            .populate('customer', 'name email phone')
            .populate('vehicle', 'registrationNumber make model')
            .populate('assignedOfficer', 'name email')
            .populate('timeline.performedBy', 'name role email');

        res.status(200).json({
            success: true,
            message: decision === 'Verified' 
                ? 'Insurance purchase document verified successfully. You can now assign an assessment officer.'
                : 'Claim rejected due to failed document verification.',
            claim: populatedClaim
        });
    } catch (error) {
        next(error);
    }
};

exports.processSettlement = async (req, res, next) => {
    try {
        const { claimId } = req.params;
        const { accountNumber, ifscCode, transactionReference } = req.body;

        const claim = await Claim.findById(claimId).populate('customer', 'name email phone');

        if (!claim) return next(new ExpressError(404, 'Claim not found.'));

        // State Machine Check: Admin can only settle Approved claims
        if (claim.status !== 'Approved') {
            return next(new ExpressError(400, `Cannot settle claim. Current status is ${claim.status}.`));
        }

        // 1. Create Settlement Record
        const settlement = await Settlement.create({
            claim: claim._id,
            authorizedBy: req.user.id,
            authorizedAmount: claim.assessment.estimatedAmount,
            customerBankDetails: { accountNumber, ifscCode },
            status: 'Processed'
        });

        // 2. Create Payment Ledger Record
        await Payment.create({
            settlement: settlement._id,
            claim: claim._id,
            amountPaid: claim.assessment.estimatedAmount,
            transactionReference,
            status: 'Success'
        });

        // 3. Update Claim Status and Timeline
        claim.status = 'Settled';
        claim.timeline.push({
            status: 'Settled',
            action: 'Payment Settled',
            performedBy: req.user.id,
            performedByRole: 'admin',
            notes: `Settlement payout of ₹${Number(claim.assessment.estimatedAmount).toLocaleString('en-IN')} confirmed via Txn Ref: ${transactionReference} to Account: ${accountNumber}.`,
            timestamp: new Date()
        });
        await claim.save();

        const populatedClaim = await Claim.findById(claimId)
            .populate('customer', 'name email phone')
            .populate('vehicle', 'registrationNumber make model')
            .populate('assignedOfficer', 'name email')
            .populate('timeline.performedBy', 'name role email');

        // Trigger notification and payout receipt email
        notifySettlementProcessed({
            claim: populatedClaim,
            customer: populatedClaim.customer,
            payoutAmount: claim.assessment.estimatedAmount,
            transactionReference,
            accountNumber
        });

        res.status(200).json({ success: true, message: 'Settlement processed successfully', claim: populatedClaim });
    } catch (error) {
        next(error);
    }
};

exports.createPolicy = async (req, res, next) => {
    try {
        const { policyName, type, coverageAmount, premium, termYears } = req.body;

        const newPolicy = await Policy.create({
            policyName,
            type,
            coverageAmount,
            premium,
            termYears
        });

        res.status(201).json({ success: true, policy: newPolicy });
    } catch (error) {
        next(error);
    }
};

/**
 * SECURE STAFF PROVISIONING (Admin Only)
 * Allows existing verified System Administrators to provision staff accounts
 * (Assessment Officers or fellow Administrators) with role validation and password hashing.
 */
exports.provisionStaff = async (req, res, next) => {
    try {
        const { name, email, password, role, phone, address } = req.body;

        // 1. Mandatory field validation
        if (!name || !email || !password || !role || !phone) {
            return next(new ExpressError(400, 'Please provide full name, email, temporary password, role, and phone number.'));
        }

        // 2. Strict Role Whitelisting (staff roles only)
        const allowedStaffRoles = ['officer', 'admin'];
        if (!allowedStaffRoles.includes(role)) {
            return next(new ExpressError(400, `Invalid staff role. Allowed roles are: ${allowedStaffRoles.join(', ')}.`));
        }

        // 3. Password length check
        if (password.length < 6) {
            return next(new ExpressError(400, 'Staff password must be at least 6 characters long.'));
        }

        // 4. Check for existing email collision
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return next(new ExpressError(400, 'A user account with this email address already exists.'));
        }

        // 5. Create the staff user account (hashed via pre-save hook in User model)
        const staffUser = await User.create({
            name,
            email,
            password,
            role,
            phone,
            address: address || 'Headquarters'
        });

        // Hide password hash from JSON response
        staffUser.password = undefined;

        res.status(201).json({
            success: true,
            message: `Staff member (${role}) provisioned successfully.`,
            user: staffUser
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET ALL STAFF MEMBERS (Admin Only)
 * Returns a list of all Assessment Officers and System Administrators.
 */
exports.getAllStaff = async (req, res, next) => {
    try {
        const staff = await User.find({ role: { $in: ['officer', 'admin'] } })
            .select('name email role phone address createdAt')
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: staff.length,
            staff
        });
    } catch (error) {
        next(error);
    }
};
