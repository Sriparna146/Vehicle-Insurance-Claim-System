import FraudRiskBadge from './FraudRiskBadge';

const FraudRiskBreakdown = ({ fraudCheck }) => {
    const score = fraudCheck?.riskScore !== undefined ? fraudCheck.riskScore : 0;
    const level = fraudCheck?.riskLevel || 'Low';
    const flaggedRules = fraudCheck?.flaggedRules || [];
    const isSuspicious = fraudCheck?.isSuspicious || false;

    // Get color for progress bar
    const getProgressBarColor = () => {
        if (score >= 75) return 'bg-danger';
        if (score >= 50) return 'bg-danger';
        if (score >= 25) return 'bg-warning';
        return 'bg-success';
    };

    // Human-friendly rule titles
    const formatRuleTitle = (ruleName) => {
        switch (ruleName) {
            case 'VEHICLE_MULTI_CLAIM_VELOCITY': return 'Multiple Claims on Same Vehicle';
            case 'RECENT_VEHICLE_CLAIM': return 'Recent Prior Claim on Vehicle';
            case 'CUSTOMER_FREQUENCY_ANOMALY': return 'High-Frequency Customer Submissions';
            case 'COVERAGE_LIMIT_EXCEEDED': return 'Claim Exceeds Policy Limit';
            case 'DISPROPORTIONATE_CLAIM_RATIO': return 'Near-Max Policy Coverage Ratio';
            case 'DELAYED_INCIDENT_REPORTING': return 'Delayed Incident Reporting';
            case 'INVALID_FUTURE_INCIDENT_DATE': return 'Future Incident Date Anomaly';
            case 'FIRST_TIME_HIGH_VALUE_OUTLIER': return 'High-Value First-Time Claim';
            default: return ruleName.replace(/_/g, ' ');
        }
    };

    return (
        <div className={`card shadow-sm mb-4 border ${isSuspicious ? 'border-danger' : 'border-light'}`}>
            <div className={`card-header py-3 d-flex justify-content-between align-items-center ${
                isSuspicious ? 'bg-danger bg-opacity-10 text-danger border-bottom border-danger' : 'bg-light text-dark'
            }`}>
                <div className="d-flex align-items-center gap-2">
                    <span style={{ fontSize: '1.1rem' }}>🛡️</span>
                    <h6 className="mb-0 fw-bold">Automated Fraud Risk Evaluation</h6>
                </div>
                <FraudRiskBadge fraudCheck={fraudCheck} showScore={false} />
            </div>

            <div className="card-body p-3">
                {/* Risk Score Progress Meter */}
                <div className="mb-3">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                        <small className="text-muted fw-bold">RISK INDEX SCORE</small>
                        <span className="fw-bold" style={{ fontSize: '0.9rem' }}>
                            {score} / 100
                        </span>
                    </div>
                    <div className="progress" style={{ height: '8px' }}>
                        <div 
                            className={`progress-bar ${getProgressBarColor()}`} 
                            role="progressbar" 
                            style={{ width: `${score}%`, transition: 'width 0.4s ease' }} 
                            aria-valuenow={score} 
                            aria-valuemin="0" 
                            aria-valuemax="100"
                        ></div>
                    </div>
                </div>

                {/* Risk Advisory Callout */}
                <div className={`p-2 rounded mb-3 small ${
                    level === 'Critical' ? 'bg-danger text-white' :
                    level === 'High' ? 'bg-danger-subtle text-danger border border-danger-subtle' :
                    level === 'Medium' ? 'bg-warning-subtle text-dark border border-warning-subtle' :
                    'bg-success-subtle text-success border border-success-subtle'
                }`}>
                    <strong>Advisory: </strong>
                    {level === 'Critical' && 'High probability of fraudulent activity. Mandatory physical cross-examination required prior to approval.'}
                    {level === 'High' && 'Significant anomalies detected in claim patterns or coverage ratio. Detailed evidence verification recommended.'}
                    {level === 'Medium' && 'Moderate heuristics triggered. Cross-check vehicle history and documentation validity.'}
                    {level === 'Low' && 'Clean submission profile. No significant duplicate claims or velocity anomalies detected.'}
                </div>

                {/* Flagged Rules List */}
                <h6 className="small text-uppercase text-muted fw-bold mb-2">Triggered Risk Heuristics</h6>
                {flaggedRules.length === 0 ? (
                    <div className="text-muted small p-2 bg-light rounded text-center border">
                        ✓ All automated fraud detection checks passed cleanly.
                    </div>
                ) : (
                    <div className="d-flex flex-column gap-2">
                        {flaggedRules.map((rule, idx) => (
                            <div key={idx} className="p-2 rounded bg-light border-start border-3 border-danger small">
                                <div className="d-flex justify-content-between align-items-center mb-1">
                                    <strong className="text-dark">{formatRuleTitle(rule.rule)}</strong>
                                    <span className="badge bg-danger-subtle text-danger">+{rule.score} pts</span>
                                </div>
                                <div className="text-secondary" style={{ fontSize: '0.78rem' }}>
                                    {rule.description}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default FraudRiskBreakdown;
