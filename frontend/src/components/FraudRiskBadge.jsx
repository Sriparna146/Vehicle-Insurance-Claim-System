const FraudRiskBadge = ({ fraudCheck, showScore = true }) => {
    const level = fraudCheck?.riskLevel || 'Low';
    const score = fraudCheck?.riskScore !== undefined ? fraudCheck.riskScore : 0;

    const config = {
        Low: {
            badgeClass: 'bg-success-subtle text-success border border-success-subtle',
            icon: '✓',
            label: 'Low Risk'
        },
        Medium: {
            badgeClass: 'bg-warning-subtle text-dark border border-warning-subtle',
            icon: '⚠️',
            label: 'Medium Risk'
        },
        High: {
            badgeClass: 'bg-danger-subtle text-danger border border-danger-subtle fw-semibold',
            icon: '🚨',
            label: 'High Risk'
        },
        Critical: {
            badgeClass: 'bg-danger text-white border border-danger fw-bold shadow-sm',
            icon: '⚡',
            label: 'Critical Risk'
        }
    };

    const current = config[level] || config.Low;

    return (
        <span 
            className={`badge rounded-pill d-inline-flex align-items-center gap-1 px-2 py-1 ${current.badgeClass}`}
            style={{ fontSize: '0.75rem' }}
            title={`Fraud Risk Score: ${score}/100`}
        >
            <span>{current.icon}</span>
            <span>{current.label}</span>
            {showScore && <span className="opacity-75">({score}%)</span>}
        </span>
    );
};

export default FraudRiskBadge;
