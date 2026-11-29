import { useState, useEffect } from 'react';
import api from '../../api/axiosInstance';
import { Link } from 'react-router-dom';

const ManageStaff = () => {
    const [staffList, setStaffList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [roleFilter, setRoleFilter] = useState('all');
    
    // Modal state for provisioning
    const [showModal, setShowModal] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'officer', // default to officer
        phone: '',
        address: 'Headquarters'
    });

    const fetchStaff = async () => {
        try {
            setLoading(true);
            const res = await api.get('/admin/staff');
            setStaffList(res.data.staff || []);
        } catch (err) {
            console.error('Failed to fetch staff members', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStaff();
    }, []);

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        setFormError('');
        setSuccessMessage('');
        setSubmitting(true);

        try {
            const res = await api.post('/admin/staff', formData);
            setSuccessMessage(res.data.message || 'Staff member provisioned successfully!');
            
            // Reset form
            setFormData({
                name: '',
                email: '',
                password: '',
                role: 'officer',
                phone: '',
                address: 'Headquarters'
            });

            // Close modal after brief delay and refresh table
            setTimeout(() => {
                setShowModal(false);
                setSuccessMessage('');
            }, 1200);

            fetchStaff();
        } catch (err) {
            setFormError(err.response?.data?.error || 'Failed to provision staff account. Please verify input.');
        } finally {
            setSubmitting(false);
        }
    };

    // Filter staff list
    const filteredStaff = staffList.filter(staff => {
        const matchesSearch = staff.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                              staff.email.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesRole = roleFilter === 'all' || staff.role === roleFilter;
        return matchesSearch && matchesRole;
    });

    const officerCount = staffList.filter(s => s.role === 'officer').length;
    const adminCount = staffList.filter(s => s.role === 'admin').length;

    return (
        <div className="mt-4 mb-5">
            {/* Header & Provision Action */}
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                <div>
                    <div className="d-flex align-items-center gap-2">
                        <span className="fs-3">👥</span>
                        <h2 className="mb-0 fw-bold">Staff & Officer Provisioning</h2>
                    </div>
                    <p className="text-muted mb-0 mt-1">
                        Securely provision and manage internal access for Assessment Officers and Administrators.
                    </p>
                </div>
                <div className="d-flex gap-2">
                    <Link to="/admin/dashboard" className="btn btn-outline-secondary">
                        ← Back to Claims
                    </Link>
                    <button 
                        type="button" 
                        className="btn btn-primary fw-bold shadow-sm d-flex align-items-center gap-2"
                        onClick={() => {
                            setFormError('');
                            setSuccessMessage('');
                            setShowModal(true);
                        }}
                    >
                        <span>+</span>
                        <span>Provision New Staff</span>
                    </button>
                </div>
            </div>

            {/* KPI Summary Cards */}
            <div className="row g-3 mb-4">
                <div className="col-md-4">
                    <div className="card border-0 shadow-sm rounded-3 p-3 bg-white">
                        <div className="d-flex align-items-center justify-content-between">
                            <div>
                                <small className="text-muted text-uppercase fw-bold">Total Staff Members</small>
                                <h3 className="fw-bold mb-0 mt-1">{staffList.length}</h3>
                            </div>
                            <span className="fs-1 text-primary">👔</span>
                        </div>
                    </div>
                </div>
                <div className="col-md-4">
                    <div className="card border-0 shadow-sm rounded-3 p-3 bg-white">
                        <div className="d-flex align-items-center justify-content-between">
                            <div>
                                <small className="text-muted text-uppercase fw-bold">Assessment Officers</small>
                                <h3 className="fw-bold mb-0 mt-1 text-warning text-dark">{officerCount}</h3>
                            </div>
                            <span className="fs-1">🔍</span>
                        </div>
                    </div>
                </div>
                <div className="col-md-4">
                    <div className="card border-0 shadow-sm rounded-3 p-3 bg-white">
                        <div className="d-flex align-items-center justify-content-between">
                            <div>
                                <small className="text-muted text-uppercase fw-bold">System Administrators</small>
                                <h3 className="fw-bold mb-0 mt-1 text-danger">{adminCount}</h3>
                            </div>
                            <span className="fs-1">🛡️</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Filters Toolbar */}
            <div className="card border-0 shadow-sm mb-4">
                <div className="card-body py-2">
                    <div className="row g-2 align-items-center">
                        <div className="col-md-7 col-lg-8">
                            <input 
                                type="text"
                                className="form-control"
                                placeholder="Search staff by name or email address..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="col-md-5 col-lg-4 d-flex gap-2">
                            <select 
                                className="form-select"
                                value={roleFilter}
                                onChange={(e) => setRoleFilter(e.target.value)}
                            >
                                <option value="all">All Roles ({staffList.length})</option>
                                <option value="officer">Assessment Officers ({officerCount})</option>
                                <option value="admin">Administrators ({adminCount})</option>
                            </select>
                        </div>
                    </div>
                </div>
            </div>

            {/* Staff Directory Table */}
            {loading ? (
                <div className="text-center py-5">
                    <div className="spinner-border text-primary" role="status"></div>
                    <p className="mt-2 text-muted">Loading staff directory...</p>
                </div>
            ) : filteredStaff.length === 0 ? (
                <div className="alert alert-info shadow-sm text-center py-4">
                    No staff members match the selected criteria.
                </div>
            ) : (
                <div className="table-responsive">
                    <table className="table table-hover align-middle shadow-sm bg-white rounded border">
                        <thead className="table-dark">
                            <tr>
                                <th>Staff Member</th>
                                <th>Role</th>
                                <th>Contact Phone</th>
                                <th>Assigned Branch / Address</th>
                                <th>Provisioned Date</th>
                                <th className="text-center">Account Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredStaff.map((staff) => (
                                <tr key={staff._id}>
                                    <td>
                                        <div className="d-flex align-items-center gap-2">
                                            <div 
                                                className="rounded-circle bg-secondary bg-opacity-25 d-flex align-items-center justify-content-center fw-bold"
                                                style={{ width: '38px', height: '38px', fontSize: '0.9rem' }}
                                            >
                                                {staff.name.charAt(0).toUpperCase()}
                                            </div>
                                            <div>
                                                <strong>{staff.name}</strong>
                                                <br />
                                                <small className="text-muted">{staff.email}</small>
                                            </div>
                                        </div>
                                    </td>
                                    <td>
                                        {staff.role === 'admin' ? (
                                            <span className="badge bg-danger px-2 py-1">
                                                🛡️ Administrator
                                            </span>
                                        ) : (
                                            <span className="badge bg-warning text-dark px-2 py-1">
                                                🔍 Assessment Officer
                                            </span>
                                        )}
                                    </td>
                                    <td>{staff.phone || 'N/A'}</td>
                                    <td>
                                        <small className="text-muted">{staff.address || 'Headquarters'}</small>
                                    </td>
                                    <td>
                                        <small className="text-muted">
                                            {staff.createdAt ? new Date(staff.createdAt).toLocaleDateString() : 'N/A'}
                                        </small>
                                    </td>
                                    <td className="text-center">
                                        <span className="badge bg-success bg-opacity-25 text-success border border-success border-opacity-50 px-2 py-1">
                                            ● Active
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Provisioning Modal */}
            {showModal && (
                <div 
                    className="modal show d-block" 
                    tabIndex="-1" 
                    style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
                >
                    <div className="modal-dialog modal-dialog-centered">
                        <div className="modal-content border-0 shadow-lg rounded-4 overflow-hidden">
                            <div className="modal-header bg-dark text-white py-3">
                                <h5 className="modal-title fw-bold d-flex align-items-center gap-2">
                                    <span>🛡️</span>
                                    <span>Provision Staff Account</span>
                                </h5>
                                <button 
                                    type="button" 
                                    className="btn-close btn-close-white" 
                                    onClick={() => setShowModal(false)}
                                    disabled={submitting}
                                />
                            </div>
                            
                            <form onSubmit={handleFormSubmit}>
                                <div className="modal-body p-4">
                                    {formError && (
                                        <div className="alert alert-danger py-2 small mb-3">
                                            {formError}
                                        </div>
                                    )}

                                    {successMessage && (
                                        <div className="alert alert-success py-2 small mb-3">
                                            ✓ {successMessage}
                                        </div>
                                    )}

                                    <div className="mb-3">
                                        <label className="form-label fw-semibold small">Full Name</label>
                                        <input 
                                            type="text" 
                                            className="form-control" 
                                            name="name" 
                                            placeholder="e.g. Officer Sarah Jenkins"
                                            value={formData.name} 
                                            onChange={handleInputChange} 
                                            required 
                                        />
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label fw-semibold small">Work Email Address</label>
                                        <input 
                                            type="email" 
                                            className="form-control" 
                                            name="email" 
                                            placeholder="sarah.jenkins@claimsystem.com"
                                            value={formData.email} 
                                            onChange={handleInputChange} 
                                            required 
                                        />
                                    </div>

                                    <div className="row mb-3">
                                        <div className="col-md-6 mb-3 mb-md-0">
                                            <label className="form-label fw-semibold small">Staff Role</label>
                                            <select 
                                                className="form-select" 
                                                name="role" 
                                                value={formData.role} 
                                                onChange={handleInputChange}
                                                required
                                            >
                                                <option value="officer">Assessment Officer</option>
                                                <option value="admin">System Administrator</option>
                                            </select>
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label fw-semibold small">Contact Phone</label>
                                            <input 
                                                type="tel" 
                                                className="form-control" 
                                                name="phone" 
                                                placeholder="+91 98765 00000"
                                                value={formData.phone} 
                                                onChange={handleInputChange} 
                                                required 
                                            />
                                        </div>
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label fw-semibold small">Temporary Password</label>
                                        <input 
                                            type="password" 
                                            className="form-control" 
                                            name="password" 
                                            placeholder="Min 6 characters"
                                            value={formData.password} 
                                            onChange={handleInputChange} 
                                            required 
                                            minLength="6" 
                                        />
                                        <small className="text-muted" style={{ fontSize: '0.72rem' }}>
                                            The staff member will use this password to sign in.
                                        </small>
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label fw-semibold small">Branch / Office Location</label>
                                        <input 
                                            type="text" 
                                            className="form-control" 
                                            name="address" 
                                            placeholder="e.g. North Zone Survey Hub, New Delhi"
                                            value={formData.address} 
                                            onChange={handleInputChange} 
                                        />
                                    </div>
                                </div>

                                <div className="modal-footer bg-light py-2">
                                    <button 
                                        type="button" 
                                        className="btn btn-secondary btn-sm" 
                                        onClick={() => setShowModal(false)}
                                        disabled={submitting}
                                    >
                                        Cancel
                                    </button>
                                    <button 
                                        type="submit" 
                                        className="btn btn-primary btn-sm fw-bold px-3"
                                        disabled={submitting}
                                    >
                                        {submitting ? 'Creating Staff Account...' : 'Provision Staff Account'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ManageStaff;
