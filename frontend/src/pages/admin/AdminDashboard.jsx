import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axiosInstance';
import StatusBadge from '../../components/StatusBadge';
import FraudRiskBadge from '../../components/FraudRiskBadge';
import ClaimTrackerModal from '../../components/ClaimTrackerModal';

const AdminDashboard = () => {
    const [claims, setClaims] = useState([]);
    const [officers, setOfficers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedClaim, setSelectedClaim] = useState(null);
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [searchTerm, setSearchTerm] = useState('');
    
    // Track which officer is selected in the dropdown for a specific claim
    const [assignments, setAssignments] = useState({});
    const [assigningId, setAssigningId] = useState(null);

    // Document Verification Modal State
    const [verifyingClaim, setVerifyingClaim] = useState(null);
    const [auditRemarks, setAuditRemarks] = useState('');
    const [verifyingLoading, setVerifyingLoading] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [claimsRes, officersRes] = await Promise.all([
                    api.get('/admin/claims'),
                    api.get('/admin/officers')
                ]);
                setClaims(claimsRes.data.claims || []);
                setOfficers(officersRes.data.officers || []);
            } catch (error) {
                console.error("Failed to fetch admin data", error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const handleAssignmentChange = (claimId, officerId) => {
        setAssignments({ ...assignments, [claimId]: officerId });
    };

    const submitAssignment = async (claimId) => {
        const officerId = assignments[claimId];
        if (!officerId) return alert('Please select an assessment officer first.');

        setAssigningId(claimId);
        try {
            const res = await api.put(`/admin/claims/${claimId}/assign`, { officerId });
            
            // Update UI locally with populated data from backend
            setClaims(claims.map(claim => {
                if (claim._id === claimId) {
                    return res.data.claim || { 
                        ...claim, 
                        status: 'Under Review', 
                        assignedOfficer: officers.find(o => o._id === officerId) 
                    };
                }
                return claim;
            }));
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to assign officer');
        } finally {
            setAssigningId(null);
        }
    };

    const handleVerifyDocument = async (decision) => {
        if (!verifyingClaim) return;
        setVerifyingLoading(true);
        try {
            const res = await api.put(`/admin/claims/${verifyingClaim._id}/verify-document`, {
                decision,
                remarks: auditRemarks
            });

            // Update claim in local state
            setClaims(claims.map(c => c._id === verifyingClaim._id ? (res.data.claim || c) : c));
            alert(res.data.message || `Document marked as ${decision}.`);
            setVerifyingClaim(null);
            setAuditRemarks('');
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to verify insurance document.');
        } finally {
            setVerifyingLoading(false);
        }
    };

    // Derived KPI Metrics
    const metrics = useMemo(() => {
        const total = claims.length;
        const needsDocAudit = claims.filter(c => c.status === 'Submitted' && c.policyVerification?.status !== 'Verified' && c.policyVerification?.status !== 'Rejected').length;
        const readyForOfficer = claims.filter(c => c.policyVerification?.status === 'Verified' && !c.assignedOfficer && c.status === 'Submitted').length;
        const highRisk = claims.filter(c => c.fraudCheck?.riskLevel === 'HIGH').length;
        const settledAmount = claims
            .filter(c => c.status === 'Settled')
            .reduce((sum, c) => sum + (c.assessment?.estimatedAmount || 0), 0);
        return { total, needsDocAudit, readyForOfficer, highRisk, settledAmount };
    }, [claims]);

    // Filtered claims
    const filteredClaims = useMemo(() => {
        return claims.filter(claim => {
            const matchesStatus = 
                statusFilter === 'ALL' ? true :
                statusFilter === 'PendingAudit' ? (claim.policyVerification?.status !== 'Verified' && claim.status !== 'Rejected') :
                statusFilter === 'Unassigned' ? (!claim.assignedOfficer && claim.policyVerification?.status === 'Verified') :
                claim.status === statusFilter;

            const custName = claim.customer?.name?.toLowerCase() || '';
            const regNo = claim.vehicle?.registrationNumber?.toLowerCase() || '';
            const search = searchTerm.toLowerCase();
            const matchesSearch = !searchTerm || custName.includes(search) || regNo.includes(search);
            return matchesStatus && matchesSearch;
        });
    }, [claims, statusFilter, searchTerm]);

    const getVehicleIcon = (type) => {
        if (type === '2-Wheeler') return '🏍️';
        if (type === 'Commercial') return '🚛';
        return '🚗';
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
                        <span className="badge bg-primary px-3 py-1 rounded-pill small fw-bold text-white shadow-sm">
                            Executive Portal
                        </span>
                        <span className="text-light small fw-medium">• Claims Command Center</span>
                    </div>
                    <h2 className="fw-bold mb-1 text-white">Administration & Document Audit Desk</h2>
                    <p className="text-light mb-0 small" style={{ color: '#cbd5e1' }}>
                        Verify customer insurance purchase documents, dispatch verified claims to surveyors, and manage settlements.
                    </p>
                </div>
                <div className="d-flex gap-2 flex-wrap">
                    <Link to="/admin/staff" className="btn btn-outline-light text-white px-3 py-2 fw-semibold rounded-3 shadow-sm d-flex align-items-center gap-2">
                        <span>👥</span>
                        <span>Manage Staff</span>
                    </Link>
                    <Link to="/admin/settlements" className="btn btn-light text-dark px-3 py-2 fw-semibold rounded-3 shadow-sm d-flex align-items-center gap-2">
                        <span>💳</span>
                        <span>Settlement Treasury</span>
                    </Link>
                </div>
            </div>

            {/* KPI Metrics Summary Bar */}
            <div className="row g-3 mb-4">
                <div className="col-sm-6 col-lg-3">
                    <div className="stat-card d-flex align-items-center gap-3">
                        <div className="stat-icon bg-primary bg-opacity-10 text-primary">
                            📊
                        </div>
                        <div>
                            <span className="text-muted small fw-semibold text-uppercase">Total System Claims</span>
                            <h3 className="fw-bold mb-0 text-dark">{metrics.total}</h3>
                        </div>
                    </div>
                </div>

                <div className="col-sm-6 col-lg-3">
                    <div className="stat-card d-flex align-items-center gap-3">
                        <div className="stat-icon bg-warning bg-opacity-10 text-warning">
                            📑
                        </div>
                        <div>
                            <span className="text-muted small fw-semibold text-uppercase">Needs Policy Audit</span>
                            <h3 className="fw-bold mb-0 text-warning">{metrics.needsDocAudit}</h3>
                        </div>
                    </div>
                </div>

                <div className="col-sm-6 col-lg-3">
                    <div className="stat-card d-flex align-items-center gap-3">
                        <div className="stat-icon bg-info bg-opacity-10 text-info">
                            ⏳
                        </div>
                        <div>
                            <span className="text-muted small fw-semibold text-uppercase">Ready for Officer</span>
                            <h3 className="fw-bold mb-0 text-primary">{metrics.readyForOfficer}</h3>
                        </div>
                    </div>
                </div>

                <div className="col-sm-6 col-lg-3">
                    <div className="stat-card d-flex align-items-center gap-3">
                        <div className="stat-icon bg-success bg-opacity-10 text-success">
                            💰
                        </div>
                        <div>
                            <span className="text-muted small fw-semibold text-uppercase">Disbursed Total</span>
                            <h3 className="fw-bold mb-0 text-success">₹{metrics.settledAmount.toLocaleString('en-IN')}</h3>
                        </div>
                    </div>
                </div>
            </div>

            {/* Claims Queue Card */}
            <div className="card card-modern border-0">
                <div className="card-header bg-white border-bottom p-3 p-md-4">
                    <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                        <div>
                            <h5 className="fw-bold mb-1">System Claims Audit & Dispatch</h5>
                            <p className="text-muted small mb-0">Audit insurance purchase documents. Verified claims can be dispatched to officers; failed documents reject the claim.</p>
                        </div>

                        {/* Search and Filters */}
                        <div className="d-flex flex-wrap gap-2 align-items-center">
                            <input 
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="Search customer or reg #..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                style={{ minWidth: '180px' }}
                            />
                            <div className="btn-group btn-group-sm" role="group">
                                {[
                                    { key: 'ALL', label: 'All' },
                                    { key: 'PendingAudit', label: 'Needs Audit' },
                                    { key: 'Unassigned', label: 'Verified & Unassigned' },
                                    { key: 'Under Review', label: 'Under Review' },
                                    { key: 'Rejected', label: 'Rejected' },
                                    { key: 'Settled', label: 'Settled' }
                                ].map((item) => (
                                    <button 
                                        key={item.key}
                                        type="button" 
                                        className={`btn ${statusFilter === item.key ? 'btn-dark' : 'btn-outline-secondary'}`}
                                        onClick={() => setStatusFilter(item.key)}
                                    >
                                        {item.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="card-body p-0">
                    {loading ? (
                        <div className="text-center py-5">
                            <div className="spinner-border text-primary" role="status"></div>
                            <p className="mt-2 text-muted small">Loading system claims ledger...</p>
                        </div>
                    ) : filteredClaims.length === 0 ? (
                        <div className="text-center py-5 px-3">
                            <span className="fs-1 d-block mb-3">📁</span>
                            <h5 className="fw-bold text-dark">No claims found</h5>
                            <p className="text-muted small mx-auto" style={{ maxWidth: '420px' }}>
                                No claims match the selected criteria.
                            </p>
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <table className="table table-hover align-middle mb-0">
                                <thead className="table-light text-muted small text-uppercase">
                                    <tr>
                                        <th className="ps-4 py-3">Filing Date</th>
                                        <th className="py-3">Customer</th>
                                        <th className="py-3">Vehicle</th>
                                        <th className="py-3">Status</th>
                                        <th className="py-3">Policy Doc Audit</th>
                                        <th className="py-3">Assigned Surveyor</th>
                                        <th className="text-center pe-4 py-3">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredClaims.map(claim => {
                                        const isDocVerified = claim.policyVerification?.status === 'Verified';
                                        const isDocRejected = claim.policyVerification?.status === 'Rejected' || claim.status === 'Rejected';
                                        const isDocPending = !isDocVerified && !isDocRejected;

                                        return (
                                            <tr key={claim._id} className="border-bottom">
                                                <td className="ps-4 py-3">
                                                    <div className="fw-bold text-dark">
                                                        {new Date(claim.createdAt).toLocaleDateString()}
                                                    </div>
                                                    <small className="text-muted font-monospace">
                                                        #{claim._id.substring(claim._id.length - 6).toUpperCase()}
                                                    </small>
                                                </td>

                                                <td className="py-3">
                                                    <div className="fw-bold text-dark">{claim.customer?.name}</div>
                                                    <small className="text-muted">{claim.customer?.email}</small>
                                                </td>

                                                <td className="py-3">
                                                    {claim.vehicle ? (
                                                        <div className="d-flex align-items-center gap-2">
                                                            <span className="fs-4">{getVehicleIcon(claim.vehicle.type)}</span>
                                                            <div>
                                                                <div className="fw-semibold text-dark">
                                                                    {claim.vehicle.make} {claim.vehicle.model}
                                                                </div>
                                                                <div className="mt-1">
                                                                    <span className="plate-badge small">
                                                                        {claim.vehicle.registrationNumber}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <span className="text-muted">N/A</span>
                                                    )}
                                                </td>

                                                <td className="py-3">
                                                    <StatusBadge status={claim.status} />
                                                    <div className="mt-1">
                                                        <FraudRiskBadge fraudCheck={claim.fraudCheck} />
                                                    </div>
                                                </td>

                                                {/* Policy Document Verification Column */}
                                                <td className="py-3">
                                                    {isDocVerified ? (
                                                        <div>
                                                            <span className="badge badge-soft-success px-2 py-1 fw-bold">
                                                                ✅ Doc Passed
                                                            </span>
                                                            {claim.documents?.insurancePolicyUpload && (
                                                                <div>
                                                                    <a 
                                                                        href={claim.documents.insurancePolicyUpload} 
                                                                        target="_blank" 
                                                                        rel="noreferrer" 
                                                                        className="small text-primary text-decoration-none fw-semibold"
                                                                    >
                                                                        View Policy ↗
                                                                    </a>
                                                                </div>
                                                            )}
                                                        </div>
                                                    ) : isDocRejected ? (
                                                        <div>
                                                            <span className="badge badge-soft-danger px-2 py-1 fw-bold">
                                                                ❌ Doc Failed
                                                            </span>
                                                            <div className="small text-danger fw-semibold">Claim Rejected</div>
                                                        </div>
                                                    ) : (
                                                        <div>
                                                            <span className="badge badge-soft-warning px-2 py-1 fw-bold d-block mb-1">
                                                                ⏳ Awaiting Audit
                                                            </span>
                                                            <button 
                                                                type="button" 
                                                                className="btn btn-warning btn-sm fw-bold px-2 py-1 shadow-sm d-inline-flex align-items-center gap-1"
                                                                onClick={() => {
                                                                    setVerifyingClaim(claim);
                                                                    setAuditRemarks('');
                                                                }}
                                                            >
                                                                <span>Verify Doc</span>
                                                                <span>&rarr;</span>
                                                            </button>
                                                        </div>
                                                    )}
                                                </td>

                                                {/* Assigned Surveyor Column */}
                                                <td className="py-3">
                                                    {claim.status === 'Rejected' ? (
                                                        <span className="badge bg-danger bg-opacity-10 text-danger border border-danger px-2 py-1 small">
                                                            Rejected (No Officer)
                                                        </span>
                                                    ) : !isDocVerified ? (
                                                        <div style={{ maxWidth: '210px' }}>
                                                            <span className="badge bg-light text-muted border px-2 py-1 small d-block mb-1">
                                                                🔒 Verification Required
                                                            </span>
                                                            <small className="text-muted" style={{ fontSize: '0.75rem' }}>
                                                                Verify insurance doc first to unlock assignment
                                                            </small>
                                                        </div>
                                                    ) : claim.assignedOfficer ? (
                                                        <div className="d-flex align-items-center gap-2">
                                                            <span className="badge badge-soft-primary px-3 py-2 rounded-pill fw-semibold">
                                                                👤 {claim.assignedOfficer.name}
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <div className="d-flex gap-1 align-items-center" style={{ maxWidth: '240px' }}>
                                                            <select 
                                                                className="form-select form-select-sm"
                                                                onChange={(e) => handleAssignmentChange(claim._id, e.target.value)}
                                                                defaultValue=""
                                                            >
                                                                <option value="" disabled>Select Officer...</option>
                                                                {officers.map(officer => (
                                                                    <option key={officer._id} value={officer._id}>
                                                                        {officer.name}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                            <button 
                                                                className="btn btn-sm btn-primary fw-semibold px-3"
                                                                onClick={() => submitAssignment(claim._id)}
                                                                disabled={assigningId === claim._id}
                                                            >
                                                                {assigningId === claim._id ? '...' : 'Assign'}
                                                            </button>
                                                        </div>
                                                    )}
                                                </td>

                                                <td className="text-center pe-4 py-3">
                                                    <button 
                                                        className="btn btn-sm btn-outline-primary px-3 py-1 fw-semibold rounded-pill shadow-sm"
                                                        onClick={() => setSelectedClaim(claim)}
                                                    >
                                                        Timeline &rarr;
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Document Verification Modal */}
            {verifyingClaim && (
                <div 
                    className="modal fade show d-block" 
                    tabIndex="-1" 
                    style={{ backgroundColor: 'rgba(0,0,0,0.7)', zIndex: 1050 }}
                    onClick={() => setVerifyingClaim(null)}
                >
                    <div 
                        className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="modal-content shadow-lg border-0 rounded-4">
                            <div className="modal-header bg-dark text-white p-3">
                                <div className="d-flex align-items-center gap-2">
                                    <span className="fs-4">🛡️</span>
                                    <div>
                                        <h5 className="modal-title mb-0 fw-bold">Audit Insurance Purchase Document</h5>
                                        <small className="text-secondary font-monospace">Claim #{verifyingClaim._id}</small>
                                    </div>
                                </div>
                                <button 
                                    type="button" 
                                    className="btn-close btn-close-white" 
                                    onClick={() => setVerifyingClaim(null)}
                                ></button>
                            </div>
                            <div className="modal-body p-4 bg-light">
                                {/* Claimant & Automobile Metadata Card */}
                                <div className="card shadow-sm border-0 mb-4 bg-white p-3">
                                    <div className="row g-3">
                                        <div className="col-md-4">
                                            <small className="text-muted d-block text-uppercase fw-semibold">Customer Profile</small>
                                            <strong className="text-dark">{verifyingClaim.customer?.name}</strong>
                                            <span className="d-block small text-muted">{verifyingClaim.customer?.email}</span>
                                        </div>
                                        <div className="col-md-4">
                                            <small className="text-muted d-block text-uppercase fw-semibold">Automobile</small>
                                            <strong className="text-dark">{verifyingClaim.vehicle?.make} {verifyingClaim.vehicle?.model}</strong>
                                            <span className="d-block small font-monospace plate-badge">{verifyingClaim.vehicle?.registrationNumber}</span>
                                        </div>
                                        <div className="col-md-4">
                                            <small className="text-muted d-block text-uppercase fw-semibold">Claim Amount & Dates</small>
                                            <strong className="text-primary">₹{verifyingClaim.claimAmount?.toLocaleString('en-IN')}</strong>
                                            <span className="d-block small text-dark">
                                                <strong>Incident:</strong> {new Date(verifyingClaim.incidentDate).toLocaleDateString()}
                                            </span>
                                            {verifyingClaim.insurancePurchaseDate && (
                                                <span className="d-block small text-muted">
                                                    <strong>Purchased:</strong> {new Date(verifyingClaim.insurancePurchaseDate).toLocaleDateString()}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Document Preview Box */}
                                <div className="card shadow-sm border-0 mb-4 bg-white p-3">
                                    <div className="d-flex justify-content-between align-items-center mb-2">
                                        <h6 className="fw-bold mb-0 text-dark d-flex align-items-center gap-1">
                                            <span>📄</span>
                                            <span>Customer Insurance Purchase Document</span>
                                        </h6>
                                        {verifyingClaim.documents?.insurancePolicyUpload && (
                                            <a 
                                                href={verifyingClaim.documents.insurancePolicyUpload} 
                                                target="_blank" 
                                                rel="noreferrer" 
                                                className="btn btn-sm btn-outline-primary fw-semibold"
                                            >
                                                Open Full Document ↗
                                            </a>
                                        )}
                                    </div>

                                    {verifyingClaim.documents?.insurancePolicyUpload ? (
                                        <div className="text-center p-3 bg-light rounded border">
                                            <a href={verifyingClaim.documents.insurancePolicyUpload} target="_blank" rel="noreferrer">
                                                <img 
                                                    src={verifyingClaim.documents.insurancePolicyUpload} 
                                                    alt="Insurance Purchase Proof" 
                                                    className="img-fluid rounded border shadow-sm"
                                                    style={{ maxHeight: '280px', objectFit: 'contain' }}
                                                    onError={(e) => {
                                                        e.target.style.display = 'none';
                                                        if (e.target.parentNode) {
                                                            e.target.parentNode.innerHTML = `<div class="p-4 text-center"><span class="fs-1">📄</span><p class="mt-2 text-muted fw-semibold">PDF Document Uploaded</p><a href="${verifyingClaim.documents.insurancePolicyUpload}" target="_blank" rel="noreferrer" class="btn btn-primary btn-sm">Click to Inspect PDF</a></div>`;
                                                        }
                                                    }}
                                                />
                                            </a>
                                            <small className="text-muted d-block mt-2">
                                                Click preview or the button above to inspect document in full resolution.
                                            </small>
                                        </div>
                                    ) : (
                                        <div className="alert alert-warning mb-0 small">
                                            No insurance policy purchase document attached.
                                        </div>
                                    )}
                                </div>

                                {/* Auditor Remarks */}
                                <div className="mb-3">
                                    <label className="form-label fw-bold small text-muted">Administrator Audit Remarks & Verification Notes</label>
                                    <textarea 
                                        className="form-control" 
                                        rows="3" 
                                        placeholder="Enter verification notes (e.g., 'Policy verified with insurance registry; valid coverage active on incident date' or 'Policy expired prior to accident date')..."
                                        value={auditRemarks}
                                        onChange={(e) => setAuditRemarks(e.target.value)}
                                    ></textarea>
                                </div>

                                <div className="alert alert-info py-2 px-3 small border mb-0 d-flex align-items-center gap-2">
                                    <span>ℹ️</span>
                                    <span>
                                        <strong>Pass:</strong> Validates policy & allows assigning an officer.<br/>
                                        <strong>Fail:</strong> Instantly rejects the claim. The claim will not go to the officer.
                                    </span>
                                </div>
                            </div>
                            <div className="modal-footer bg-white border-top p-3 d-flex justify-content-between">
                                <button 
                                    type="button" 
                                    className="btn btn-outline-secondary" 
                                    onClick={() => setVerifyingClaim(null)}
                                >
                                    Cancel
                                </button>
                                <div className="d-flex gap-2">
                                    <button 
                                        type="button" 
                                        className="btn btn-danger fw-bold shadow-sm d-flex align-items-center gap-1"
                                        disabled={verifyingLoading}
                                        onClick={() => handleVerifyDocument('Rejected')}
                                    >
                                        <span>❌ Fail & Reject Claim</span>
                                    </button>
                                    <button 
                                        type="button" 
                                        className="btn btn-success fw-bold shadow-sm d-flex align-items-center gap-1"
                                        disabled={verifyingLoading}
                                        onClick={() => handleVerifyDocument('Verified')}
                                    >
                                        <span>✅ Pass & Verify Document</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal for viewing the complete chronological journey */}
            {selectedClaim && (
                <ClaimTrackerModal 
                    claim={selectedClaim} 
                    onClose={() => setSelectedClaim(null)} 
                />
            )}
        </div>
    );
};

export default AdminDashboard;
