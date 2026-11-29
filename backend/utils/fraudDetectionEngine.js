const Claim = require('../models/Claim');
const Policy = require('../models/Policy');

/**
 * Intelligent Rule-Based Fraud Detection & Risk Scoring Engine
 * Analyzes historical patterns, vehicle velocity, and policy coverage thresholds.
 */
exports.evaluateFraudRisk = async ({
    customerId,
    vehicleId,
    policyId,
    claimAmount,
    incidentDate,
    insurancePurchaseDate
}) => {
    const flaggedRules = [];
    let totalScore = 0;
    const requestedAmount = Number(claimAmount);
    const incidentDateTime = new Date(incidentDate).getTime();
    const now = Date.now();

    try {
        // -------------------------------------------------------------
        // Rule 0: Policy Inception vs Incident Timing Heuristics
        // -------------------------------------------------------------
        if (insurancePurchaseDate) {
            const purchaseDateTime = new Date(insurancePurchaseDate).getTime();
            const daysFromPurchaseToIncident = (incidentDateTime - purchaseDateTime) / (1000 * 60 * 60 * 24);

            if (daysFromPurchaseToIncident < 0) {
                // Critical Fraud Violation: Incident happened BEFORE policy was purchased!
                const score = 80;
                totalScore += score;
                flaggedRules.push({
                    rule: 'PRE_INCEPTION_INCIDENT_FRAUD',
                    score,
                    description: `Critical Fraud Indicator: Incident date (${new Date(incidentDate).toLocaleDateString()}) occurred ${Math.abs(Math.round(daysFromPurchaseToIncident))} day(s) BEFORE policy purchase date (${new Date(insurancePurchaseDate).toLocaleDateString()}). Vehicle was uninsured at time of incident.`
                });
            } else if (daysFromPurchaseToIncident <= 3) {
                // Extremely High Risk: Incident within 72 hours of buying policy
                const score = 50;
                totalScore += score;
                flaggedRules.push({
                    rule: 'IMMEDIATE_POST_INCEPTION_CLAIM',
                    score,
                    description: `High Risk Velocity: Incident occurred only ${Math.max(0, Math.round(daysFromPurchaseToIncident))} day(s) after policy purchase. High correlation with pre-existing damage.`
                });
            } else if (daysFromPurchaseToIncident <= 14) {
                // Moderate Risk: Claim within 2 weeks of purchase
                const score = 25;
                totalScore += score;
                flaggedRules.push({
                    rule: 'EARLY_INCEPTION_CLAIM_VELOCITY',
                    score,
                    description: `Early Claim Alert: Incident occurred within ${Math.round(daysFromPurchaseToIncident)} days of policy inception.`
                });
            }
        }
        // -------------------------------------------------------------
        // Rule 1: Duplicate or Recent Active Claims for Same Vehicle
        // -------------------------------------------------------------
        const ninetyDaysAgo = new Date(now - 90 * 24 * 60 * 60 * 1000);
        const vehicleClaimsCount = await Claim.countDocuments({
            vehicle: vehicleId,
            createdAt: { $gte: ninetyDaysAgo }
        });

        if (vehicleClaimsCount >= 2) {
            const score = 45;
            totalScore += score;
            flaggedRules.push({
                rule: 'VEHICLE_MULTI_CLAIM_VELOCITY',
                score,
                description: `High vehicle risk: ${vehicleClaimsCount} other claim(s) filed for this vehicle in the last 90 days.`
            });
        } else if (vehicleClaimsCount === 1) {
            const score = 30;
            totalScore += score;
            flaggedRules.push({
                rule: 'RECENT_VEHICLE_CLAIM',
                score,
                description: 'Vehicle already had another claim filed within the past 90 days.'
            });
        }

        // -------------------------------------------------------------
        // Rule 2: Customer High-Frequency Claim Submissions (Velocity)
        // -------------------------------------------------------------
        const sixMonthsAgo = new Date(now - 180 * 24 * 60 * 60 * 1000);
        const customerClaimsCount = await Claim.countDocuments({
            customer: customerId,
            createdAt: { $gte: sixMonthsAgo }
        });

        if (customerClaimsCount >= 2) {
            const score = 30;
            totalScore += score;
            flaggedRules.push({
                rule: 'CUSTOMER_FREQUENCY_ANOMALY',
                score,
                description: `Customer account has submitted ${customerClaimsCount} other claim(s) in the past 6 months.`
            });
        }

        // -------------------------------------------------------------
        // Rule 3: Disproportionate Amount vs. Policy Coverage
        // -------------------------------------------------------------
        const policy = await Policy.findById(policyId);
        if (policy && policy.coverageAmount) {
            const coverageRatio = requestedAmount / policy.coverageAmount;

            if (coverageRatio > 1.0) {
                const score = 40;
                totalScore += score;
                flaggedRules.push({
                    rule: 'COVERAGE_LIMIT_EXCEEDED',
                    score,
                    description: `Claim amount (₹${requestedAmount.toLocaleString('en-IN')}) exceeds 100% of maximum policy coverage (₹${policy.coverageAmount.toLocaleString('en-IN')}).`
                });
            } else if (coverageRatio >= 0.85) {
                const score = 25;
                totalScore += score;
                flaggedRules.push({
                    rule: 'DISPROPORTIONATE_CLAIM_RATIO',
                    score,
                    description: `Claim amount represents ${(coverageRatio * 100).toFixed(0)}% of the total policy coverage limit.`
                });
            }
        }

        // -------------------------------------------------------------
        // Rule 4: Incident Reporting Delay or Anomaly
        // -------------------------------------------------------------
        const diffInDays = (now - incidentDateTime) / (1000 * 60 * 60 * 24);

        if (diffInDays < 0) {
            const score = 50;
            totalScore += score;
            flaggedRules.push({
                rule: 'INVALID_FUTURE_INCIDENT_DATE',
                score,
                description: 'Incident date is registered in the future relative to server time.'
            });
        } else if (diffInDays > 60) {
            const score = 20;
            totalScore += score;
            flaggedRules.push({
                rule: 'DELAYED_INCIDENT_REPORTING',
                score,
                description: `Incident was reported ${Math.round(diffInDays)} days after occurrence (standard window is 60 days).`
            });
        }

        // -------------------------------------------------------------
        // Rule 5: High-Value First-Time Claim Outlier
        // -------------------------------------------------------------
        const allTimeClaimsCount = await Claim.countDocuments({ customer: customerId });
        if (allTimeClaimsCount === 0 && requestedAmount >= 250000) {
            const score = 15;
            totalScore += score;
            flaggedRules.push({
                rule: 'FIRST_TIME_HIGH_VALUE_OUTLIER',
                score,
                description: `First claim on account is an unusually high-value payout request (₹${requestedAmount.toLocaleString('en-IN')}).`
            });
        }

    } catch (err) {
        console.error('⚠️ [FraudDetectionEngine Warning]: Error evaluating heuristics:', err.message);
    }

    // Cap the score between 0 and 100
    const finalScore = Math.min(100, Math.max(0, totalScore));

    // Determine Risk Level Categorization
    let riskLevel = 'Low';
    if (finalScore >= 75) {
        riskLevel = 'Critical';
    } else if (finalScore >= 50) {
        riskLevel = 'High';
    } else if (finalScore >= 25) {
        riskLevel = 'Medium';
    }

    const isSuspicious = finalScore >= 50;

    return {
        riskScore: finalScore,
        riskLevel,
        isSuspicious,
        flaggedRules,
        analyzedAt: new Date()
    };
};
