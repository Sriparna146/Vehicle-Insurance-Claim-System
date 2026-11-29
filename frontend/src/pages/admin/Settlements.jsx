import { useState, useEffect, useMemo } from 'react';
import api from '../../api/axiosInstance';
import StatusBadge from '../../components/StatusBadge';

const Settlements = () => {
    const [claims, setClaims] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('ALL');
    
    // State for the active claim being settled and the form data
    const [settlingClaimId, setSettlingClaimId] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    const [settlementData, setSettlementData] = useState({
        accountNumber: '',
        ifscCode: '',
        transactionReference: ''
    });

    useEffect(() => {
        const fetchApprovedClaims = async () => {
            try {
                const response = await api.get('/admin/claims');
                // Filter only Approved or Settled claims for this view
                const readyForSettlement = (response.data.claims || []).filter(
                    c => c.status === 'Approved' || c.status === 'Settled'
                );
                setClaims(readyForSettlement);
            } catch (error) {
                console.error("Failed to fetch claims", error);
            } finally {
                setLoading(false);
            }
        };
        fetchApprovedClaims();
    }, []);

    // Derived KPI Metrics
    const metrics = useMemo(() => {
        const readyCount = claims.filter(c => c.status === 'Approved').length;
        const settledCount = claims.filter(c => c.status === 'Settled').length;
        const pendingPayoutSum = claims
            .filter(c => c.status === 'Approved')
            .reduce((sum, c) => sum + (c.assessment?.estimatedAmount || 0), 0);
        const settledPayoutSum = claims
            .filter(c => c.status === 'Settled')
            .reduce((sum, c) => sum + (c.assessment?.estimatedAmount || 0), 0);

        return { readyCount, settledCount, pendingPayoutSum, settledPayoutSum };
    }, [claims]);

    const filteredClaims = useMemo(() => {
        if (statusFilter === 'ALL') return claims;
        return claims.filter(c => c.status === statusFilter);
    }, [claims, statusFilter]);

    const handleAutoGenerateRef = () => {
        const randomRef = 'TXN-' + Math.random().toString(36).substring(2, 8).toUpperCase() + '-' + Date.now().toString().slice(-4);
        setSettlementData(prev => ({ ...prev, transactionReference: randomRef }));
    };

    const handleProcess = async (e, claimId) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await api.post(`/admin/claims/${claimId}/settle`, settlementData);
            
            // Update UI locally to reflect the settled status
            setClaims(claims.map(claim => 
                claim._id === claimId ? { ...claim, status: 'Settled' } : claim
            ));
            
            // Close the form
            setSettlingClaimId(null);
            setSettlementData({ accountNumber: '', ifscCode: '', transactionReference: '' });
            setSuccessMessage('Settlement disbursed and transaction recorded successfully!');
            setTimeout(() => setSuccessMessage(''), 5000);
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to process settlement.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="mb-5">
            {/* Header Banner */}
            <div 
                className="portal-banner bg-dark text-white d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3"
                style={{ background: 'linear-gradient(135deg, #0b1120 0%, #0f172a 50%, #1e293b 100%)', color: '#ffffff' }}
            >
                <div>
                    <div className="d-flex align-items-center gap-2 mb-2">
                        <span className="badge bg-success px-3 py-1 rounded-pill small fw-bold text-white shadow-sm">
                            Treasury & Finance
                        </span>
                        <span className="text-light small fw-medium">• Payout Authorizations</span>
                    </div>
                    <h2 className="fw-bold mb-1 text-white">Settlement & Payout Operations</h2>
                    <p className="text-light mb-0 small" style={{ color: '#cbd5e1' }}>
                        Authorize final bank transfers for surveyor-approved assessments and issue audit certificates.
                    </p>
                </div>
            </div>

            {successMessage && (
                <div className="alert alert-success py-2 px-3 small rounded-3 d-flex align-items-center gap-2 mb-4 shadow-sm">
                    <span>✅</span>
                    <div>{successMessage}</div>
                </div>
            )}

            {/* KPI Metrics Cards */}
            <div className="row g-3 mb-4">
                <div className="col-sm-6 col-lg-3">
                    <div className="stat-card d-flex align-items-center gap-3">
                        <div className="stat-icon bg-warning bg-opacity-10 text-warning">
                            ⏳
                        </div>
                        <div>
                            <span className="text-muted small fw-semibold text-uppercase">Ready for Payout</span>
                            <h3 className="fw-bold mb-0 text-dark">{metrics.readyCount}</h3>
                        </div>
                    </div>
                </div>

                <div className="col-sm-6 col-lg-3">
                    <div className="stat-card d-flex align-items-center gap-3">
                        <div className="stat-icon bg-info bg-opacity-10 text-info">
                            💳
                        </div>
                        <div>
                            <span className="text-muted small fw-semibold text-uppercase">Pending Payout Sum</span>
                            <h3 className="fw-bold mb-0 text-primary">₹{metrics.pendingPayoutSum.toLocaleString('en-IN')}</h3>
                        </div>
                    </div>
                </div>

                <div className="col-sm-6 col-lg-3">
                    <div className="stat-card d-flex align-items-center gap-3">
                        <div className="stat-icon bg-success bg-opacity-10 text-success">
                            ✅
                        </div>
                        <div>
                            <span className="text-muted small fw-semibold text-uppercase">Settled Claims</span>
                            <h3 className="fw-bold mb-0 text-dark">{metrics.settledCount}</h3>
                        </div>
                    </div>
                </div>

                <div className="col-sm-6 col-lg-3">
                    <div className="stat-card d-flex align-items-center gap-3">
                        <div className="stat-icon bg-success bg-opacity-10 text-success">
                            🏦
                        </div>
                        <div>
                            <span className="text-muted small fw-semibold text-uppercase">Disbursed Total</span>
                            <h3 className="fw-bold mb-0 text-success">₹{metrics.settledPayoutSum.toLocaleString('en-IN')}</h3>
                        </div>
                    </div>
                </div>
            </div>

            {/* Filter Tabs */}
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0">Claim Settlement Portfolio</h5>
                <div className="btn-group btn-group-sm" role="group">
                    <button 
                        type="button" 
                        className={`btn ${statusFilter === 'ALL' ? 'btn-dark' : 'btn-outline-secondary'}`}
                        onClick={() => setStatusFilter('ALL')}
                    >
                        All ({claims.length})
                    </button>
                    <button 
                        type="button" 
                        className={`btn ${statusFilter === 'Approved' ? 'btn-dark' : 'btn-outline-secondary'}`}
                        onClick={() => setStatusFilter('Approved')}
                    >
                        Awaiting Payout ({metrics.readyCount})
                    </button>
                    <button 
                        type="button" 
                        className={`btn ${statusFilter === 'Settled' ? 'btn-dark' : 'btn-outline-secondary'}`}
                        onClick={() => setStatusFilter('Settled')}
                    >
                        Disbursed ({metrics.settledCount})
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="text-center py-5">
                    <div className="spinner-border text-primary" role="status"></div>
                    <p className="mt-2 text-muted small">Loading approved claims...</p>
                </div>
            ) : filteredClaims.length === 0 ? (
                <div className="card card-modern border-0 p-5 text-center">
                    <span className="fs-1 d-block mb-3">🏦</span>
                    <h5 className="fw-bold text-dark">No claims awaiting settlement</h5>
                    <p className="text-muted small mx-auto" style={{ maxWidth: '420px' }}>
                        When surveyors approve claims in the assessment queue, they will appear here ready for wire transfer authorization.
                    </p>
                </div>
            ) : (
                <div className="row g-4">
                    {filteredClaims.map(claim => (
                        <div className="col-md-6 col-lg-6" key={claim._id}>
                            <div className={`card card-modern h-100 border-0 ${
                                claim.status === 'Settled' ? 'border-top border-4 border-success' : 'border-top border-4 border-primary'
                            }`}>
                                <div className="card-header bg-white border-bottom p-3 d-flex justify-content-between align-items-center">
                                    <div>
                                        <h6 className="fw-bold text-dark mb-0">{claim.customer?.name}</h6>
                                        <small className="text-muted">{claim.customer?.email}</small>
                                    </div>
                                    <StatusBadge status={claim.status} />
                                </div>

                                <div className="card-body p-3 p-md-4">
                                    <div className="p-3 bg-light rounded-3 mb-3">
                                        <div className="d-flex justify-content-between align-items-center mb-2">
                                            <span className="small text-muted fw-semibold">Insured Automobile</span>
                                            <span className="plate-badge small">{claim.vehicle?.registrationNumber}</span>
                                        </div>
                                        <div className="d-flex justify-content-between align-items-center mb-1">
                                            <span className="small text-muted">Vehicle Model:</span>
                                            <strong className="small text-dark">{claim.vehicle?.make} {claim.vehicle?.model}</strong>
                                        </div>
                                        <div className="d-flex justify-content-between align-items-center">
                                            <span className="small text-muted">Assessment Officer:</span>
                                            <span className="small fw-semibold text-primary">{claim.assignedOfficer?.name || 'Assigned Surveyor'}</span>
                                        </div>
                                    </div>

                                    <div className="d-flex align-items-center justify-content-between p-3 bg-success bg-opacity-10 rounded-3 mb-3 border border-success border-opacity-25">
                                        <div>
                                            <span className="small text-uppercase fw-semibold text-muted">Authorized Payout</span>
                                            <h4 className="fw-bold text-success mb-0">
                                                ₹{claim.assessment?.estimatedAmount?.toLocaleString('en-IN')}
                                            </h4>
                                        </div>
                                        {claim.status === 'Settled' && (
                                            <span className="badge bg-success px-3 py-2 rounded-pill">
                                                ✓ Transferred
                                            </span>
                                        )}
                                    </div>

                                    {claim.status === 'Approved' && settlingClaimId !== claim._id && (
                                        <button 
                                            className="btn btn-primary w-100 py-2 fw-bold rounded-3 shadow-sm d-flex align-items-center justify-content-center gap-2"
                                            onClick={() => setSettlingClaimId(claim._id)}
                                        >
                                            <span>💳</span>
                                            <span>Process Wire Transfer</span>
                                        </button>
                                    )}

                                    {/* Inline Settlement Form */}
                                    {settlingClaimId === claim._id && (
                                        <form onSubmit={(e) => handleProcess(e, claim._id)} className="bg-light p-3 rounded-3 border">
                                            <h6 className="fw-bold text-dark mb-2">Disbursement Bank Details</h6>
                                            <div className="mb-2">
                                                <label className="form-label small fw-semibold text-muted mb-1">Beneficiary Account Number</label>
                                                <input 
                                                    type="text" 
                                                    className="form-control form-control-sm font-monospace" 
                                                    placeholder="e.g. 9876543210123" 
                                                    required
                                                    value={settlementData.accountNumber} 
                                                    onChange={e => setSettlementData({ ...settlementData, accountNumber: e.target.value })} 
                                                />
                                            </div>

                                            <div className="mb-2">
                                                <label className="form-label small fw-semibold text-muted mb-1">Bank IFSC Code</label>
                                                <input 
                                                    type="text" 
                                                    className="form-control form-control-sm font-monospace" 
                                                    placeholder="e.g. HDFC0001234" 
                                                    required
                                                    value={settlementData.ifscCode} 
                                                    onChange={e => setSettlementData({ ...settlementData, ifscCode: e.target.value.toUpperCase() })} 
                                                />
                                            </div>

                                            <div className="mb-3">
                                                <div className="d-flex justify-content-between align-items-center mb-1">
                                                    <label className="form-label small fw-semibold text-muted mb-0">NEFT / RTGS Ref ID</label>
                                                    <button 
                                                        type="button" 
                                                        className="btn btn-link btn-sm p-0 text-decoration-none small"
                                                        onClick={handleAutoGenerateRef}
                                                    >
                                                        Auto-Generate
                                                    </button>
                                                </div>
                                                <input 
                                                    type="text" 
                                                    className="form-control form-control-sm font-monospace" 
                                                    placeholder="e.g. TXN-78942-NEFT" 
                                                    required
                                                    value={settlementData.transactionReference} 
                                                    onChange={e => setSettlementData({ ...settlementData, transactionReference: e.target.value })} 
                                                />
                                            </div>

                                            <div className="d-flex gap-2">
                                                <button 
                                                    type="submit" 
                                                    className="btn btn-success btn-sm w-100 fw-bold shadow-sm"
                                                    disabled={submitting}
                                                >
                                                    {submitting ? 'Disbursing...' : 'Confirm Transfer & Settle'}
                                                </button>
                                                <button 
                                                    type="button" 
                                                    className="btn btn-outline-secondary btn-sm" 
                                                    onClick={() => setSettlingClaimId(null)}
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        </form>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Settlements;
