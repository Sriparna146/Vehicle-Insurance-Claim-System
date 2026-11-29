import ClaimTimeline from './ClaimTimeline';
import StatusBadge from './StatusBadge';
import FraudRiskBadge from './FraudRiskBadge';

const ClaimTrackerModal = ({ claim, onClose }) => {
    if (!claim) return null;

    return (
        <div 
            className="modal fade show d-block" 
            tabIndex="-1" 
            style={{ backgroundColor: 'rgba(0,0,0,0.65)', zIndex: 1050 }}
            onClick={onClose}
        >
            <div 
                className="modal-dialog modal-lg modal-dialog-scrollable modal-dialog-centered" 
                onClick={(e) => e.stopPropagation()}
            >
                <div className="modal-content shadow-lg border-0">
                    <div className="modal-header bg-dark text-white py-3">
                        <div>
                            <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                                <h5 className="modal-title mb-0 fw-bold">Claim Tracking & Journey</h5>
                                <StatusBadge status={claim.status} />
                                <FraudRiskBadge fraudCheck={claim.fraudCheck} />
                            </div>
                            <small className="text-secondary font-monospace">Claim ID: {claim._id}</small>
                        </div>
                        <button 
                            type="button" 
                            className="btn-close btn-close-white" 
                            aria-label="Close"
                            onClick={onClose}
                        ></button>
                    </div>

                    <div className="modal-body p-4 bg-light">
                        {/* Quick Metadata Summary */}
                        <div className="card shadow-sm border-0 mb-4 bg-white">
                            <div className="card-body p-3">
                                <div className="row g-3">
                                    <div className="col-sm-6 col-md-3">
                                        <small className="text-muted d-block">Vehicle</small>
                                        <strong className="text-dark">
                                            {claim.vehicle ? `${claim.vehicle.make} ${claim.vehicle.model}` : 'N/A'}
                                        </strong>
                                        <span className="d-block small text-muted font-monospace">{claim.vehicle?.registrationNumber}</span>
                                    </div>

                                    <div className="col-sm-6 col-md-3">
                                        <small className="text-muted d-block">Policy & Dates</small>
                                        <strong className="text-dark">{claim.policy?.policyName || 'Standard Policy'}</strong>
                                        <span className="d-block small text-muted">Incident: {new Date(claim.incidentDate).toLocaleDateString()}</span>
                                        {claim.insurancePurchaseDate && (
                                            <span className="d-block small text-muted">Purchased: {new Date(claim.insurancePurchaseDate).toLocaleDateString()}</span>
                                        )}
                                        <div className="d-flex flex-wrap gap-1 mt-1">
                                            {claim.reason && (
                                                <span className="badge badge-soft-primary small">{claim.reason}</span>
                                            )}
                                            {claim.policyVerification?.status === 'Verified' ? (
                                                <span className="badge badge-soft-success small">✓ Doc Verified</span>
                                            ) : claim.policyVerification?.status === 'Rejected' ? (
                                                <span className="badge badge-soft-danger small">✕ Doc Failed</span>
                                            ) : (
                                                <span className="badge badge-soft-warning small">⏳ Doc Audit Pending</span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="col-sm-6 col-md-3">
                                        <small className="text-muted d-block">Claim Amount</small>
                                        <strong className="text-danger">
                                            ₹{claim.claimAmount?.toLocaleString('en-IN')}
                                        </strong>
                                        {claim.assessment?.estimatedAmount > 0 && (
                                            <span className="d-block small text-success fw-bold">
                                                Approved: ₹{claim.assessment.estimatedAmount.toLocaleString('en-IN')}
                                            </span>
                                        )}
                                    </div>

                                    <div className="col-sm-6 col-md-3">
                                        <small className="text-muted d-block">Assigned Officer</small>
                                        <strong className="text-dark">
                                            {claim.assignedOfficer?.name || 'Pending Assignment'}
                                        </strong>
                                        <span className="d-block small text-muted">{claim.assignedOfficer?.email || 'N/A'}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Interactive Visual Timeline */}
                        <ClaimTimeline 
                            timeline={claim.timeline} 
                            currentStatus={claim.status} 
                            createdAt={claim.createdAt} 
                        />
                    </div>

                    <div className="modal-footer bg-white border-top py-2">
                        <button type="button" className="btn btn-secondary px-4" onClick={onClose}>
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ClaimTrackerModal;
