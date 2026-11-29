import StatusBadge from './StatusBadge';

const ClaimTimeline = ({ timeline = [], currentStatus = 'Submitted', createdAt = null }) => {
    // Standard stages in the state machine
    const stages = [
        { key: 'Submitted', label: '1. Submitted' },
        { key: 'Under Review', label: '2. Under Review' },
        { 
            key: currentStatus === 'Rejected' ? 'Rejected' : 'Approved', 
            label: currentStatus === 'Rejected' ? '3. Rejected' : '3. Assessment' 
        },
        { key: 'Settled', label: '4. Settled' }
    ];

    // Determine stage index
    const getStageIndex = (status) => {
        switch (status) {
            case 'Submitted': return 0;
            case 'Under Review': return 1;
            case 'Assessment Completed': return 2;
            case 'Approved': return 2;
            case 'Rejected': return 2;
            case 'Settled': return 3;
            default: return 0;
        }
    };

    const currentStageIndex = getStageIndex(currentStatus);

    // Fallback if claim was created before timeline ledger was activated
    const displayTimeline = timeline && timeline.length > 0 
        ? timeline 
        : [
            {
                status: currentStatus,
                action: 'Status Record',
                performedByRole: 'system',
                notes: `Current claim status is ${currentStatus}.`,
                timestamp: createdAt || new Date()
            }
        ];

    // Format role for badge
    const getRoleBadge = (role, user) => {
        const nameText = user?.name ? ` • ${user.name}` : '';
        switch (role) {
            case 'admin':
                return <span className="badge bg-dark">Admin{nameText}</span>;
            case 'officer':
                return <span className="badge bg-primary">Officer{nameText}</span>;
            case 'customer':
                return <span className="badge bg-secondary">Customer{nameText}</span>;
            default:
                return <span className="badge bg-info text-dark">System</span>;
        }
    };

    return (
        <div className="claim-timeline-wrapper">
            {/* Visual State Machine Progress Bar */}
            <div className="card shadow-sm border-0 mb-4 bg-light">
                <div className="card-body p-4">
                    {/* Header with clear separation */}
                    <div className="d-flex justify-content-between align-items-center mb-4 pb-2 border-bottom">
                        <span className="text-uppercase text-muted fw-bold small">Claim Lifecycle Journey</span>
                        <div className="d-flex align-items-center gap-2">
                            <small className="text-muted">Current State:</small>
                            <StatusBadge status={currentStatus} />
                        </div>
                    </div>

                    {/* Stepper with proper center-aligned connecting bar */}
                    <div className="position-relative pt-2 pb-1 mx-2">
                        {/* Background track line */}
                        <div 
                            className="position-absolute bg-secondary bg-opacity-25"
                            style={{
                                top: '24px',
                                left: '40px',
                                right: '40px',
                                height: '4px',
                                zIndex: 0
                            }}
                        >
                            {/* Active filled line */}
                            <div 
                                className={`h-100 ${currentStatus === 'Rejected' ? 'bg-danger' : 'bg-success'}`}
                                style={{ 
                                    width: `${(currentStageIndex / (stages.length - 1)) * 100}%`,
                                    transition: 'width 0.4s ease'
                                }}
                            ></div>
                        </div>

                        {/* Milestones / Nodes */}
                        <div className="d-flex justify-content-between position-relative" style={{ zIndex: 1 }}>
                            {stages.map((stage, idx) => {
                                const isCompleted = idx < currentStageIndex || (currentStatus === 'Settled' && idx === 3);
                                const isCurrent = idx === currentStageIndex && currentStatus !== 'Settled';
                                const isRejected = currentStatus === 'Rejected' && idx === 2;

                                let circleClass = 'bg-white text-secondary border border-2 border-secondary';
                                if (isRejected) {
                                    circleClass = 'bg-danger text-white border border-2 border-danger shadow-sm';
                                } else if (isCompleted) {
                                    circleClass = 'bg-success text-white border border-2 border-success shadow-sm';
                                } else if (isCurrent) {
                                    circleClass = 'bg-primary text-white border border-3 border-light shadow';
                                }

                                return (
                                    <div 
                                        key={stage.key} 
                                        className="d-flex flex-column align-items-center" 
                                        style={{ width: '80px', maxWidth: '25%' }}
                                    >
                                        <div 
                                            className={`rounded-circle d-flex align-items-center justify-content-center fw-bold ${circleClass}`}
                                            style={{ 
                                                width: '32px', 
                                                height: '32px', 
                                                fontSize: '0.82rem',
                                                transition: 'all 0.2s ease'
                                            }}
                                        >
                                            {isRejected ? '✕' : isCompleted ? '✓' : idx + 1}
                                        </div>
                                        <span 
                                            className={`small mt-2 text-center fw-semibold ${
                                                isCurrent ? 'text-primary' : isCompleted ? 'text-dark' : 'text-muted'
                                            }`} 
                                            style={{ fontSize: '0.75rem', lineHeight: '1.2' }}
                                        >
                                            {stage.label}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>

            {/* Detailed Chronological Activity Ledger */}
            <div className="card shadow-sm border-0">
                <div className="card-header bg-white border-bottom py-3 d-flex justify-content-between align-items-center">
                    <h6 className="mb-0 fw-bold">Chronological Activity Ledger</h6>
                    <span className="badge bg-light text-dark border">
                        {displayTimeline.length} {displayTimeline.length === 1 ? 'Event' : 'Events'} Recorded
                    </span>
                </div>
                <div className="card-body p-4">
                    <div className="timeline-container">
                        {displayTimeline.map((item, index) => {
                            const isLatest = index === displayTimeline.length - 1;
                            return (
                                <div className="timeline-item d-flex pb-4 position-relative" key={item._id || index}>
                                    {/* Timeline connector vertical line */}
                                    {index < displayTimeline.length - 1 && (
                                        <div 
                                            className="timeline-connector position-absolute bg-secondary opacity-25"
                                            style={{
                                                left: '15px',
                                                top: '32px',
                                                bottom: '0',
                                                width: '2px'
                                            }}
                                        ></div>
                                    )}

                                    {/* Timeline Marker Dot */}
                                    <div className="flex-shrink-0 me-3 position-relative" style={{ zIndex: 1 }}>
                                        <div 
                                            className={`rounded-circle d-flex align-items-center justify-content-center text-white shadow-sm ${
                                                item.status === 'Approved' ? 'bg-success' :
                                                item.status === 'Rejected' ? 'bg-danger' :
                                                item.status === 'Settled' ? 'bg-dark' :
                                                item.status === 'Under Review' ? 'bg-info' : 'bg-primary'
                                            }`}
                                            style={{ width: '32px', height: '32px', fontSize: '0.85rem' }}
                                        >
                                            {index + 1}
                                        </div>
                                    </div>

                                    {/* Event Content Box */}
                                    <div className="flex-grow-1 bg-light p-3 rounded border">
                                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                                            <div className="d-flex align-items-center gap-2">
                                                <h6 className="mb-0 fw-bold text-dark">{item.action}</h6>
                                                <StatusBadge status={item.status} />
                                            </div>
                                            <div className="d-flex align-items-center gap-2">
                                                {getRoleBadge(item.performedByRole, item.performedBy)}
                                                <small className="text-muted fw-semibold">
                                                    {new Date(item.timestamp).toLocaleString('en-IN', {
                                                        day: 'numeric',
                                                        month: 'short',
                                                        year: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    })}
                                                </small>
                                            </div>
                                        </div>

                                        {item.notes && (
                                            <p className="mb-0 text-secondary small bg-white p-2 rounded border-start border-3 border-primary">
                                                {item.notes}
                                            </p>
                                        )}

                                        {isLatest && (
                                            <div className="mt-2 text-end">
                                                <span className="badge bg-success-subtle text-success border border-success-subtle small">
                                                    Current Active Stage
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ClaimTimeline;
