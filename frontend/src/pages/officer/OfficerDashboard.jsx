import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axiosInstance';
import StatusBadge from '../../components/StatusBadge';

const OfficerDashboard = () => {
    const [claims, setClaims] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        const fetchAssignedClaims = async () => {
            try {
                const response = await api.get('/officer/claims');
                setClaims(response.data.claims || []);
            } catch (error) {
                console.error("Error fetching assigned claims:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchAssignedClaims();
    }, []);

    // Derived KPI metrics
    const metrics = useMemo(() => {
        const total = claims.length;
        const pending = claims.filter(c => c.status === 'Under Review').length;
        const approved = claims.filter(c => c.status === 'Approved').length;
        const settled = claims.filter(c => c.status === 'Settled').length;
        const totalUnderReviewVal = claims
            .filter(c => c.status === 'Under Review')
            .reduce((sum, c) => sum + (c.claimAmount || 0), 0);
        return { total, pending, approved, settled, totalUnderReviewVal };
    }, [claims]);

    // Filtered claims
    const filteredClaims = useMemo(() => {
        return claims.filter(claim => {
            const matchesStatus = statusFilter === 'ALL' || claim.status === statusFilter;
            const customerName = claim.customer?.name?.toLowerCase() || '';
            const regNo = claim.vehicle?.registrationNumber?.toLowerCase() || '';
            const search = searchTerm.toLowerCase();
            const matchesSearch = !searchTerm || customerName.includes(search) || regNo.includes(search);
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
                            Surveyor Portal
                        </span>
                        <span className="text-light small fw-medium">• Technical Assessment Desk</span>
                    </div>
                    <h2 className="fw-bold mb-1 text-white">Assessment Officer Workspace</h2>
                    <p className="text-light mb-0 small" style={{ color: '#cbd5e1' }}>
                        Inspect damage photos pinned in 3D, audit automated fraud scores, and issue approved claim settlements.
                    </p>
                </div>
                <div className="d-flex align-items-center gap-2">
                    <span className="badge bg-light text-dark px-3 py-2 rounded-3 fw-bold shadow-sm">
                        {metrics.pending} Claim(s) Awaiting Review
                    </span>
                </div>
            </div>

            {/* KPI Summary Cards */}
            <div className="row g-3 mb-4">
                <div className="col-sm-6 col-lg-3">
                    <div className="stat-card d-flex align-items-center gap-3">
                        <div className="stat-icon bg-primary bg-opacity-10 text-primary">
                            📁
                        </div>
                        <div>
                            <span className="text-muted small fw-semibold text-uppercase">Assigned Total</span>
                            <h3 className="fw-bold mb-0 text-dark">{metrics.total}</h3>
                        </div>
                    </div>
                </div>

                <div className="col-sm-6 col-lg-3">
                    <div className="stat-card d-flex align-items-center gap-3">
                        <div className="stat-icon bg-warning bg-opacity-10 text-warning">
                            🔍
                        </div>
                        <div>
                            <span className="text-muted small fw-semibold text-uppercase">Pending Review</span>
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
                            <span className="text-muted small fw-semibold text-uppercase">Approved</span>
                            <h3 className="fw-bold mb-0 text-dark">{metrics.approved}</h3>
                        </div>
                    </div>
                </div>

                <div className="col-sm-6 col-lg-3">
                    <div className="stat-card d-flex align-items-center gap-3">
                        <div className="stat-icon bg-info bg-opacity-10 text-info">
                            ⚖️
                        </div>
                        <div>
                            <span className="text-muted small fw-semibold text-uppercase">Pipeline Value</span>
                            <h3 className="fw-bold mb-0 text-primary">₹{metrics.totalUnderReviewVal.toLocaleString('en-IN')}</h3>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Assessments Table Card */}
            <div className="card card-modern border-0">
                <div className="card-header bg-white border-bottom p-3 p-md-4">
                    <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                        <div>
                            <h5 className="fw-bold mb-1">Assigned Claims Queue</h5>
                            <p className="text-muted small mb-0">Open an assessment to inspect 3D damage hotspots and finalize decisions.</p>
                        </div>

                        {/* Search and Filter */}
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
                                {['ALL', 'Under Review', 'Approved', 'Settled'].map((status) => (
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
                            <p className="mt-2 text-muted small">Loading assigned claims queue...</p>
                        </div>
                    ) : filteredClaims.length === 0 ? (
                        <div className="text-center py-5 px-3">
                            <span className="fs-1 d-block mb-3">🗂️</span>
                            <h5 className="fw-bold text-dark">No claims in this view</h5>
                            <p className="text-muted small mx-auto" style={{ maxWidth: '420px' }}>
                                {claims.length === 0 
                                    ? "You currently have no claims assigned to your surveyor queue. Claims will appear here once dispatched by administrators."
                                    : "No claims matched your filter criteria."}
                            </p>
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <table className="table table-hover align-middle mb-0">
                                <thead className="table-light text-muted small text-uppercase">
                                    <tr>
                                        <th className="ps-4 py-3">Claim Reference</th>
                                        <th className="py-3">Customer Profile</th>
                                        <th className="py-3">Vehicle Details</th>
                                        <th className="py-3">Claim Amount</th>
                                        <th className="py-3">Status</th>
                                        <th className="text-center pe-4 py-3">Assessment Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredClaims.map(claim => (
                                        <tr key={claim._id} className="border-bottom">
                                            <td className="ps-4 py-3">
                                                <span className="font-monospace fw-bold text-dark">
                                                    #{claim._id.substring(claim._id.length - 8).toUpperCase()}
                                                </span>
                                                <br/>
                                                <small className="text-muted">
                                                    {new Date(claim.createdAt).toLocaleDateString()}
                                                </small>
                                            </td>

                                            <td className="py-3">
                                                <div className="fw-bold text-dark">{claim.customer?.name}</div>
                                                <small className="text-muted d-block">{claim.customer?.phone}</small>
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
                                                <div className="fw-bold text-dark fs-6">
                                                    ₹{claim.claimAmount?.toLocaleString('en-IN')}
                                                </div>
                                                {claim.assessment?.estimatedAmount > 0 && (
                                                    <small className="text-success fw-semibold d-block">
                                                        Assessed: ₹{claim.assessment.estimatedAmount.toLocaleString('en-IN')}
                                                    </small>
                                                )}
                                            </td>

                                            <td className="py-3">
                                                <StatusBadge status={claim.status} />
                                            </td>

                                            <td className="text-center pe-4 py-3">
                                                {claim.status === 'Settled' ? (
                                                    <Link 
                                                        to={`/officer/review/${claim._id}`} 
                                                        className="btn btn-outline-success btn-sm px-3 py-1 fw-semibold rounded-pill"
                                                    >
                                                        View Settlement &rarr;
                                                    </Link>
                                                ) : claim.status === 'Under Review' ? (
                                                    <Link 
                                                        to={`/officer/review/${claim._id}`} 
                                                        className="btn btn-primary btn-sm px-3 py-1 fw-bold rounded-pill shadow-sm"
                                                    >
                                                        Review & Assess &rarr;
                                                    </Link>
                                                ) : (
                                                    <Link 
                                                        to={`/officer/review/${claim._id}`} 
                                                        className="btn btn-outline-secondary btn-sm px-3 py-1 fw-semibold rounded-pill"
                                                    >
                                                        View Assessment &rarr;
                                                    </Link>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default OfficerDashboard;
