import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axiosInstance';
import StatusBadge from '../../components/StatusBadge';
import ClaimTrackerModal from '../../components/ClaimTrackerModal';

const Dashboard = () => {
    const [claims, setClaims] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedClaim, setSelectedClaim] = useState(null);
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        const fetchMyClaims = async () => {
            try {
                const response = await api.get('/claims/my-claims');
                setClaims(response.data.claims || []);
            } catch (error) {
                console.error("Failed to fetch claims", error);
            } finally {
                setLoading(false);
            }
        };
        fetchMyClaims();
    }, []);

    // Derived KPI Metrics
    const metrics = useMemo(() => {
        const total = claims.length;
        const pending = claims.filter(c => c.status === 'Submitted' || c.status === 'Under Review').length;
        const approvedOrSettled = claims.filter(c => c.status === 'Approved' || c.status === 'Settled').length;
        const totalPayout = claims.reduce((sum, c) => sum + (c.assessment?.estimatedAmount || 0), 0);
        return { total, pending, approvedOrSettled, totalPayout };
    }, [claims]);

    // Filtered claims
    const filteredClaims = useMemo(() => {
        return claims.filter(claim => {
            const matchesStatus = statusFilter === 'ALL' || claim.status === statusFilter;
            const regNo = claim.vehicle?.registrationNumber?.toLowerCase() || '';
            const makeModel = `${claim.vehicle?.make || ''} ${claim.vehicle?.model || ''}`.toLowerCase();
            const search = searchTerm.toLowerCase();
            const matchesSearch = !searchTerm || regNo.includes(search) || makeModel.includes(search);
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
                            Customer Portal
                        </span>
                        <span className="text-light small fw-medium">• Live Updates</span>
                    </div>
                    <h2 className="fw-bold mb-1 text-white">Claims Command Center</h2>
                    <p className="text-light mb-0 small" style={{ color: '#cbd5e1' }}>
                        Monitor active claims, examine 3D damage assessments, and track payout timelines in real time.
                    </p>
                </div>
                <div className="d-flex gap-2 flex-wrap">
                    <Link to="/customer/vehicles" className="btn btn-outline-light text-white px-3 py-2 fw-semibold rounded-3 shadow-sm">
                        🚗 My Vehicles
                    </Link>
                    <Link to="/customer/new-claim" className="btn btn-primary px-4 py-2 fw-bold rounded-3 shadow-sm d-flex align-items-center gap-2">
                        <span>+</span>
                        <span>File New Claim</span>
                    </Link>
                </div>
            </div>

            {/* KPI Metrics Cards */}
            <div className="row g-3 mb-4">
                <div className="col-sm-6 col-lg-3">
                    <div className="stat-card d-flex align-items-center gap-3">
                        <div className="stat-icon bg-primary bg-opacity-10 text-primary">
                            📋
                        </div>
                        <div>
                            <span className="text-muted small fw-semibold text-uppercase">Total Filed</span>
                            <h3 className="fw-bold mb-0 text-dark">{metrics.total}</h3>
                        </div>
                    </div>
                </div>

                <div className="col-sm-6 col-lg-3">
                    <div className="stat-card d-flex align-items-center gap-3">
                        <div className="stat-icon bg-warning bg-opacity-10 text-warning">
                            ⏳
                        </div>
                        <div>
                            <span className="text-muted small fw-semibold text-uppercase">In Review</span>
                            <h3 className="fw-bold mb-0 text-dark">{metrics.pending}</h3>
                        </div>
                    </div>
                </div>

                <div className="col-sm-6 col-lg-3">
                    <div className="stat-card d-flex align-items-center gap-3">
                        <div className="stat-icon bg-success bg-opacity-10 text-success">
                            ✅
                        </div>
                        <div>
                            <span className="text-muted small fw-semibold text-uppercase">Approved / Settled</span>
                            <h3 className="fw-bold mb-0 text-dark">{metrics.approvedOrSettled}</h3>
                        </div>
                    </div>
                </div>

                <div className="col-sm-6 col-lg-3">
                    <div className="stat-card d-flex align-items-center gap-3">
                        <div className="stat-icon bg-info bg-opacity-10 text-info">
                            💰
                        </div>
                        <div>
                            <span className="text-muted small fw-semibold text-uppercase">Total Approved</span>
                            <h3 className="fw-bold mb-0 text-success">₹{metrics.totalPayout.toLocaleString('en-IN')}</h3>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Area */}
            <div className="card card-modern border-0">
                <div className="card-header bg-white border-bottom p-3 p-md-4">
                    <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                        <div>
                            <h5 className="fw-bold mb-1">Claim History & Tracking</h5>
                            <p className="text-muted small mb-0">Select any claim to view its live multi-step processing timeline.</p>
                        </div>
                        
                        {/* Search and Filters */}
                        <div className="d-flex flex-wrap gap-2 align-items-center">
                            <input 
                                type="text"
                                className="form-control form-control-sm"
                                placeholder="Search vehicle or reg #..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                style={{ minWidth: '180px' }}
                            />
                            <div className="btn-group btn-group-sm" role="group">
                                {['ALL', 'Submitted', 'Under Review', 'Approved', 'Settled'].map((status) => (
                                    <button 
                                        key={status}
                                        type="button" 
                                        className={`btn ${statusFilter === status ? 'btn-dark' : 'btn-outline-secondary'}`}
                                        onClick={() => setStatusFilter(status)}
                                    >
                                        {status === 'ALL' ? 'All' : status}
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
                            <p className="mt-2 text-muted small">Loading your claim portfolio...</p>
                        </div>
                    ) : filteredClaims.length === 0 ? (
                        <div className="text-center py-5 px-3">
                            <span className="fs-1 d-block mb-3">🛡️</span>
                            <h5 className="fw-bold text-dark">No claims found</h5>
                            <p className="text-muted small mx-auto" style={{ maxWidth: '420px' }}>
                                {claims.length === 0 
                                    ? "You have not filed any insurance claims yet. Whenever an incident happens, file a claim in minutes with 3D damage mapping."
                                    : "No claims matched your search or status filter. Try clearing the filter."}
                            </p>
                            {claims.length === 0 && (
                                <Link to="/customer/new-claim" className="btn btn-primary px-4 py-2 fw-semibold rounded-3 mt-2 shadow-sm">
                                    File Your First Claim &rarr;
                                </Link>
                            )}
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <table className="table table-hover align-middle mb-0">
                                <thead className="table-light text-muted small text-uppercase">
                                    <tr>
                                        <th className="ps-4 py-3">Incident & Filing</th>
                                        <th className="py-3">Insured Vehicle</th>
                                        <th className="py-3">Claimed / Approved</th>
                                        <th className="py-3">Status</th>
                                        <th className="text-center pe-4 py-3">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredClaims.map(claim => (
                                        <tr key={claim._id} className="border-bottom">
                                            <td className="ps-4 py-3">
                                                <div className="fw-bold text-dark">
                                                    {new Date(claim.incidentDate).toLocaleDateString(undefined, {
                                                        year: 'numeric',
                                                        month: 'short',
                                                        day: 'numeric'
                                                    })}
                                                </div>
                                                <small className="text-muted">
                                                    Filed: {new Date(claim.createdAt).toLocaleDateString()}
                                                </small>
                                            </td>
                                            <td className="py-3">
                                                {claim.vehicle ? (
                                                    <div className="d-flex align-items-center gap-2">
                                                        <span className="fs-4">{getVehicleIcon(claim.vehicle.type)}</span>
                                                        <div>
                                                            <div className="fw-bold text-dark">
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
                                                <div className="fw-bold text-dark fs-6">
                                                    ₹{claim.claimAmount?.toLocaleString('en-IN')}
                                                </div>
                                                {claim.assessment?.estimatedAmount > 0 && (
                                                    <div className="mt-1">
                                                        <span className="badge badge-soft-success fw-semibold">
                                                            Approved: ₹{claim.assessment.estimatedAmount.toLocaleString('en-IN')}
                                                        </span>
                                                    </div>
                                                )}
                                            </td>
                                            <td className="py-3">
                                                <StatusBadge status={claim.status} />
                                            </td>
                                            <td className="text-center pe-4 py-3">
                                                <button 
                                                    type="button" 
                                                    className="btn btn-outline-primary btn-sm px-3 py-1 fw-semibold rounded-pill shadow-sm d-inline-flex align-items-center gap-1"
                                                    onClick={() => setSelectedClaim(claim)}
                                                >
                                                    <span>Track Journey</span>
                                                    <span>&rarr;</span>
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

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

export default Dashboard;
