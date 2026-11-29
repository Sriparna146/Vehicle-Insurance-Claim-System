import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../../api/axiosInstance';
import StatusBadge from '../../components/StatusBadge';
import ClaimTimeline from '../../components/ClaimTimeline';
import FraudRiskBreakdown from '../../components/FraudRiskBreakdown';
import VehicleInspectionCanvas from '../../components/3d/VehicleInspectionCanvas';
import HotspotPhotoModal from '../../components/3d/HotspotPhotoModal';
import ErrorBoundary from '../../components/ErrorBoundary';

const ClaimReview = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    
    const [claim, setClaim] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    
    // 3D Hotspot Inspection State
    const [activeHotspotPhoto, setActiveHotspotPhoto] = useState(null);
    const [selected3DZone, setSelected3DZone] = useState(null);

    // Assessment Form State
    const [assessment, setAssessment] = useState({
        estimatedAmount: '',
        remarks: '',
        decision: 'Pending'
    });

    useEffect(() => {
        const fetchClaim = async () => {
            try {
                const response = await api.get(`/officer/claims/${id}`);
                setClaim(response.data.claim);
                // Pre-fill form if assessment already exists
                if (response.data.claim.assessment?.decision !== 'Pending') {
                    setAssessment({
                        estimatedAmount: response.data.claim.assessment.estimatedAmount || '',
                        remarks: response.data.claim.assessment.remarks || '',
                        decision: response.data.claim.assessment.decision || 'Pending'
                    });
                }
            } catch (err) {
                setError(err.response?.data?.error || 'Failed to load claim details.');
            } finally {
                setLoading(false);
            }
        };
        fetchClaim();
    }, [id]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');

        if (assessment.decision === 'Pending') {
            setError('Please select either Approved or Rejected to submit the assessment.');
            setSubmitting(false);
            return;
        }

        try {
            await api.put(`/officer/claims/${id}/assess`, assessment);
            navigate('/officer/dashboard');
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to submit assessment.');
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="text-center py-5">
                <div className="spinner-border text-primary" role="status"></div>
                <p className="mt-2 text-muted small">Loading inspection review workspace...</p>
            </div>
        );
    }

    if (error && !claim) {
        return (
            <div className="alert alert-danger my-4 p-4 rounded-3">
                <h5>Unable to load claim</h5>
                <p className="mb-2">{error}</p>
                <Link to="/officer/dashboard" className="btn btn-outline-danger btn-sm">
                    &larr; Return to Assigned Queue
                </Link>
            </div>
        );
    }

    if (!claim) return null;

    const isCompleted = claim.status === 'Approved' || claim.status === 'Rejected' || claim.status === 'Settled';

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
                    <div className="d-flex align-items-center gap-2 mb-2 flex-wrap">
                        <Link to="/officer/dashboard" className="text-light text-decoration-none small fw-semibold hover-underline">
                            &larr; Assigned Queue
                        </Link>
                        <span className="text-light small">/</span>
                        <span className="badge bg-primary px-3 py-1 rounded-pill small fw-bold text-white shadow-sm">
                            Claim #{claim._id.substring(claim._id.length - 8).toUpperCase()}
                        </span>
                    </div>
                    <div className="d-flex align-items-center gap-3">
                        <h2 className="fw-bold mb-0 text-white">Underwriting & Assessment Review</h2>
                        <StatusBadge status={claim.status} />
                    </div>
                    <p className="text-light mb-0 small mt-1" style={{ color: '#cbd5e1' }}>
                        Incident on {new Date(claim.incidentDate).toLocaleDateString()} • Reported on {new Date(claim.createdAt).toLocaleDateString()}
                    </p>
                </div>
                <div>
                    <Link to="/officer/dashboard" className="btn btn-outline-light text-white px-3 py-2 fw-semibold rounded-3 shadow-sm">
                        &larr; Back to Queue
                    </Link>
                </div>
            </div>

            {error && (
                <div className="alert alert-danger py-2 px-3 small rounded-3 d-flex align-items-center gap-2 mb-4">
                    <span>⚠️</span>
                    <div>{error}</div>
                </div>
            )}

            <div className="row g-4">
                {/* Left Main Column: Incident, 3D Canvas, Documentation, Timeline */}
                <div className="col-lg-8">
                    {/* Customer & Automobile Overview Card */}
                    <div className="card card-modern border-0 mb-4">
                        <div className="card-header bg-white border-bottom p-3 p-md-4 d-flex justify-content-between align-items-center">
                            <h5 className="fw-bold mb-0">Claim Specifications</h5>
                            <span className="badge bg-dark rounded-pill px-3 py-1 small">
                                {claim.vehicle?.type || '4-Wheeler'}
                            </span>
                        </div>
                        <div className="card-body p-3 p-md-4">
                            <div className="row g-3 mb-4">
                                <div className="col-md-6">
                                    <div className="p-3 bg-light rounded-3 h-100">
                                        <span className="text-muted small fw-semibold text-uppercase d-block mb-1">
                                            Claimant Profile
                                        </span>
                                        <h6 className="fw-bold text-dark mb-1">{claim.customer?.name}</h6>
                                        <p className="mb-1 small text-muted">
                                            <strong>Phone:</strong> {claim.customer?.phone}
                                        </p>
                                        <p className="mb-0 small text-muted">
                                            <strong>Email:</strong> {claim.customer?.email}
                                        </p>
                                    </div>
                                </div>

                                <div className="col-md-6">
                                    <div className="p-3 bg-light rounded-3 h-100">
                                        <span className="text-muted small fw-semibold text-uppercase d-block mb-1">
                                            Automobile & Coverage
                                        </span>
                                        <div className="d-flex align-items-center gap-2 mb-1">
                                            <span className="fs-4">{getVehicleIcon(claim.vehicle?.type)}</span>
                                            <div>
                                                <h6 className="fw-bold text-dark mb-0">
                                                    {claim.vehicle?.make} {claim.vehicle?.model} ({claim.vehicle?.year})
                                                </h6>
                                                <span className="plate-badge small mt-1">
                                                    {claim.vehicle?.registrationNumber}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="mt-2 small text-muted">
                                            <strong>Policy:</strong> {claim.policy?.policyName || 'Standard Comprehensive'}
                                            {claim.insurancePurchaseDate && (
                                                <div className="mt-1">
                                                    <strong>Inception Date:</strong> {new Date(claim.insurancePurchaseDate).toLocaleDateString()}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {claim.reason && (
                                <div className="mb-3 p-3 bg-light rounded-3 border d-flex align-items-center justify-content-between">
                                    <div>
                                        <span className="text-muted small fw-semibold text-uppercase d-block mb-1">Primary Claim Reason / Cause</span>
                                        <span className="badge bg-dark fs-6 px-3 py-2 rounded-3 fw-bold">
                                            {claim.reason}
                                        </span>
                                    </div>
                                    <span className="badge bg-primary bg-opacity-10 text-primary border border-primary px-3 py-1 rounded-pill small">
                                        Reported Cause
                                    </span>
                                </div>
                            )}

                            <div className="mb-3">
                                <label className="form-label fw-bold text-dark small text-uppercase">Claimant Statement</label>
                                <div className="p-3 bg-light rounded-3 border small text-dark lh-base">
                                    {claim.description}
                                </div>
                            </div>

                            <div className="d-flex align-items-center justify-content-between p-3 bg-primary bg-opacity-10 rounded-3 border border-primary border-opacity-25">
                                <div>
                                    <span className="text-muted small fw-semibold text-uppercase">Claimed Amount</span>
                                    <h4 className="fw-bold text-primary mb-0">
                                        ₹{claim.claimAmount?.toLocaleString('en-IN')}
                                    </h4>
                                </div>
                                {claim.assessment?.estimatedAmount > 0 && (
                                    <div className="text-end">
                                        <span className="text-muted small fw-semibold text-uppercase">Assessed Payout</span>
                                        <h4 className="fw-bold text-success mb-0">
                                            ₹{claim.assessment.estimatedAmount.toLocaleString('en-IN')}
                                        </h4>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Feature 5: Multi-Model Interactive 3D Vehicle Inspection */}
                    <div className="mb-4">
                        <ErrorBoundary title="3D Digital Twin Inspection View Suspended">
                            <VehicleInspectionCanvas 
                                vehicleType={claim.vehicle?.type || '4-Wheeler'}
                                damageHotspots={claim.damageHotspots || []} 
                                selectedZone={selected3DZone}
                                onSelectHotspot={(zone, data) => {
                                    setSelected3DZone(zone);
                                    if (data?.photoUrl) {
                                        setActiveHotspotPhoto(data);
                                    }
                                }}
                            />
                        </ErrorBoundary>
                    </div>

                    {/* Uploaded Documentation & Evidence Gallery */}
                    <div className="card card-modern border-0 mb-4">
                        <div className="card-header bg-white border-bottom p-3 p-md-4">
                            <h5 className="fw-bold mb-0">Submitted Photographic & Legal Evidence</h5>
                        </div>
                        <div className="card-body p-3 p-md-4">
                            <div className="row g-3 mb-4">
                                <div className="col-md-4">
                                    <div className="border rounded-3 p-3 text-center bg-light h-100">
                                        <h6 className="fw-bold text-dark mb-2">Registration (RC)</h6>
                                        <a href={claim.documents?.rcUpload} target="_blank" rel="noreferrer" className="d-block overflow-hidden rounded border">
                                            <img 
                                                src={claim.documents?.rcUpload} 
                                                alt="RC Document" 
                                                className="img-fluid rounded hover-lift" 
                                                style={{ maxHeight: '160px', objectFit: 'contain' }} 
                                            />
                                        </a>
                                        <small className="text-muted d-block mt-2">RC Paper</small>
                                    </div>
                                </div>

                                <div className="col-md-4">
                                    <div className="border rounded-3 p-3 text-center bg-light h-100">
                                        <h6 className="fw-bold text-dark mb-2">Driving License</h6>
                                        <a href={claim.documents?.licenseUpload} target="_blank" rel="noreferrer" className="d-block overflow-hidden rounded border">
                                            <img 
                                                src={claim.documents?.licenseUpload} 
                                                alt="Driving License" 
                                                className="img-fluid rounded hover-lift" 
                                                style={{ maxHeight: '160px', objectFit: 'contain' }} 
                                            />
                                        </a>
                                        <small className="text-muted d-block mt-2">Driver License</small>
                                    </div>
                                </div>

                                <div className="col-md-4">
                                    <div className="border border-success border-opacity-50 rounded-3 p-3 text-center bg-success bg-opacity-10 h-100">
                                        <div className="d-flex align-items-center justify-content-center gap-1 mb-2">
                                            <h6 className="fw-bold text-success mb-0">Policy Purchase Doc</h6>
                                        </div>
                                        {claim.documents?.insurancePolicyUpload ? (
                                            <a href={claim.documents.insurancePolicyUpload} target="_blank" rel="noreferrer" className="d-block overflow-hidden rounded border bg-white">
                                                <img 
                                                    src={claim.documents.insurancePolicyUpload} 
                                                    alt="Policy Purchase Proof" 
                                                    className="img-fluid rounded hover-lift" 
                                                    style={{ maxHeight: '160px', objectFit: 'contain' }} 
                                                />
                                            </a>
                                        ) : (
                                            <div className="p-3 text-muted small">No document file</div>
                                        )}
                                        <span className="badge bg-success mt-2 small">
                                            ✓ Admin Verified
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <h6 className="fw-bold text-dark mb-2">Damage Photo Gallery ({claim.documents?.damagePhotos?.length || 0})</h6>
                            <div className="d-flex flex-wrap gap-3">
                                {claim.documents?.damagePhotos?.map((photo, index) => (
                                    <div key={index} className="position-relative">
                                        <a href={photo} target="_blank" rel="noreferrer" className="d-block border rounded-3 overflow-hidden shadow-sm hover-lift">
                                            <img 
                                                src={photo} 
                                                alt={`Damage ${index + 1}`} 
                                                style={{ height: '110px', width: '140px', objectFit: 'cover' }} 
                                            />
                                        </a>
                                        <span className="badge bg-dark position-absolute bottom-0 start-0 m-1 small">
                                            Photo #{index + 1}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Activity & Status Timeline */}
                    <div className="mb-4">
                        <ClaimTimeline 
                            timeline={claim.timeline} 
                            currentStatus={claim.status} 
                            createdAt={claim.createdAt} 
                        />
                    </div>
                </div>

                {/* Right Sticky Sidebar: Fraud Risk Breakdown & Assessment Decision */}
                <div className="col-lg-4">
                    <div className="position-sticky" style={{ top: '2rem' }}>
                        {/* Intelligent Fraud Detection Breakdown */}
                        <div className="mb-4">
                            <FraudRiskBreakdown fraudCheck={claim.fraudCheck} />
                        </div>

                        {/* Assessment Decision Form Card */}
                        <div className="card card-modern border-0">
                            <div className="card-header bg-dark text-white p-3 rounded-top">
                                <h5 className="fw-bold mb-0 text-white">Underwriter Assessment</h5>
                            </div>
                            <div className="card-body p-3 p-md-4">
                                {isCompleted ? (
                                    <div className="p-3 bg-light rounded-3 border">
                                        <span className="badge bg-success mb-2 px-3 py-1">Assessment Finalized</span>
                                        <h6 className="fw-bold mb-1">Decision: {claim.assessment?.decision}</h6>
                                        <p className="mb-1 text-success fw-bold fs-5">
                                            Approved: ₹{claim.assessment?.estimatedAmount?.toLocaleString('en-IN')}
                                        </p>
                                        <p className="mb-0 small text-muted">
                                            <strong>Surveyor Remarks:</strong> {claim.assessment?.remarks || 'None provided'}
                                        </p>
                                    </div>
                                ) : (
                                    <form onSubmit={handleSubmit}>
                                        <div className="mb-3">
                                            <div className="d-flex justify-content-between align-items-center mb-1">
                                                <label className="form-label fw-bold small text-muted mb-0">
                                                    Approved Payout Amount (₹)
                                                </label>
                                                <button
                                                    type="button"
                                                    className="btn btn-link btn-sm p-0 text-decoration-none small"
                                                    onClick={() => setAssessment({ ...assessment, estimatedAmount: claim.claimAmount })}
                                                >
                                                    Full Claim
                                                </button>
                                            </div>
                                            <div className="input-group">
                                                <span className="input-group-text">₹</span>
                                                <input 
                                                    type="number" 
                                                    className="form-control" 
                                                    value={assessment.estimatedAmount} 
                                                    onChange={(e) => setAssessment({ ...assessment, estimatedAmount: e.target.value })} 
                                                    required 
                                                    min="0"
                                                    max={claim.claimAmount}
                                                    placeholder="e.g. 20000"
                                                />
                                            </div>
                                            <small className="text-muted">Requested: ₹{claim.claimAmount?.toLocaleString('en-IN')}</small>
                                        </div>

                                        <div className="mb-3">
                                            <label className="form-label fw-bold small text-muted">Assessment Remarks & Findings</label>
                                            <textarea 
                                                className="form-control" 
                                                rows="3" 
                                                value={assessment.remarks} 
                                                onChange={(e) => setAssessment({ ...assessment, remarks: e.target.value })} 
                                                required
                                                placeholder="Detail the technical reasoning, verified damage zones, and deductions..."
                                            ></textarea>
                                        </div>

                                        <div className="mb-4">
                                            <label className="form-label fw-bold small text-muted">Final Underwriter Decision</label>
                                            <select 
                                                className="form-select" 
                                                value={assessment.decision} 
                                                onChange={(e) => setAssessment({ ...assessment, decision: e.target.value })}
                                            >
                                                <option value="Pending">-- Select Decision --</option>
                                                <option value="Approved">✅ Approve Claim for Payout</option>
                                                <option value="Rejected">❌ Reject Claim</option>
                                            </select>
                                        </div>

                                        <button 
                                            type="submit" 
                                            className="btn btn-primary w-100 py-2 fw-bold rounded-3 shadow-sm d-flex align-items-center justify-content-center gap-2" 
                                            disabled={submitting}
                                        >
                                            {submitting ? (
                                                <>
                                                    <span className="spinner-border spinner-border-sm" role="status"></span>
                                                    <span>Submitting Assessment...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <span>Confirm Assessment</span>
                                                    <span>&rarr;</span>
                                                </>
                                            )}
                                        </button>
                                    </form>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal for viewing high-res photo when an officer clicks a 3D hotspot */}
            {activeHotspotPhoto && (
                <HotspotPhotoModal 
                    hotspot={activeHotspotPhoto} 
                    onClose={() => setActiveHotspotPhoto(null)} 
                />
            )}
        </div>
    );
};

export default ClaimReview;
