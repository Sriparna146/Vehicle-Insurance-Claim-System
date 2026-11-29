import { useState, useEffect } from 'react';
import api from '../../api/axiosInstance';

const ManagePolicies = () => {
    const [policies, setPolicies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    const [error, setError] = useState('');
    
    const [formData, setFormData] = useState({
        policyName: '',
        type: 'Comprehensive',
        coverageAmount: '',
        premium: '',
        termYears: 1
    });

    useEffect(() => {
        const fetchPolicies = async () => {
            try {
                const response = await api.get('/policies');
                setPolicies(response.data.policies || []);
            } catch (error) {
                console.error("Failed to fetch policies", error);
            } finally {
                setLoading(false);
            }
        };
        fetchPolicies();
    }, []);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        setSuccessMessage('');

        try {
            const response = await api.post('/admin/policies', formData);
            setPolicies([...policies, response.data.policy]);
            setFormData({ policyName: '', type: 'Comprehensive', coverageAmount: '', premium: '', termYears: 1 });
            setSuccessMessage(`Policy "${response.data.policy.policyName}" published successfully!`);
            setTimeout(() => setSuccessMessage(''), 5000);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to create policy');
        } finally {
            setSubmitting(false);
        }
    };

    const getTypeBadgeClass = (type) => {
        if (type === 'Zero-Depreciation') return 'badge-soft-primary';
        if (type === 'Third-Party') return 'badge-soft-warning';
        return 'badge-soft-success';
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
                            Product Underwriting
                        </span>
                        <span className="text-light small fw-medium">• Plan Catalog</span>
                    </div>
                    <h2 className="fw-bold mb-1 text-white">Insurance Policy Products</h2>
                    <p className="text-light mb-0 small" style={{ color: '#cbd5e1' }}>
                        Define auto coverage limits, set annual premiums, and publish new underwriting products to customers.
                    </p>
                </div>
            </div>

            {successMessage && (
                <div className="alert alert-success py-2 px-3 small rounded-3 d-flex align-items-center gap-2 mb-4 shadow-sm">
                    <span>✅</span>
                    <div>{successMessage}</div>
                </div>
            )}

            {error && (
                <div className="alert alert-danger py-2 px-3 small rounded-3 d-flex align-items-center gap-2 mb-4 shadow-sm">
                    <span>⚠️</span>
                    <div>{error}</div>
                </div>
            )}

            <div className="row g-4">
                {/* Create Policy Column */}
                <div className="col-lg-4">
                    <div className="card card-modern border-0">
                        <div className="card-header bg-white border-bottom p-3 p-md-4">
                            <h5 className="fw-bold mb-1">Create Insurance Product</h5>
                            <p className="text-muted small mb-0">Publish a new coverage tier for vehicle owners.</p>
                        </div>
                        <div className="card-body p-3 p-md-4">
                            <form onSubmit={handleSubmit}>
                                <div className="mb-3">
                                    <label className="form-label fw-semibold small text-muted">Policy Name</label>
                                    <input 
                                        type="text" 
                                        className="form-control" 
                                        name="policyName" 
                                        value={formData.policyName} 
                                        onChange={handleChange} 
                                        required 
                                        placeholder="e.g. Platinum Bumper Guard" 
                                    />
                                </div>

                                <div className="mb-3">
                                    <label className="form-label fw-semibold small text-muted">Policy Tier / Type</label>
                                    <select 
                                        className="form-select" 
                                        name="type" 
                                        value={formData.type} 
                                        onChange={handleChange}
                                    >
                                        <option value="Comprehensive">Comprehensive Cover</option>
                                        <option value="Third-Party">Third-Party Liability Only</option>
                                        <option value="Zero-Depreciation">Zero-Depreciation (Bumper-to-Bumper)</option>
                                    </select>
                                </div>

                                <div className="mb-3">
                                    <label className="form-label fw-semibold small text-muted">Coverage Limit (₹)</label>
                                    <div className="input-group">
                                        <span className="input-group-text">₹</span>
                                        <input 
                                            type="number" 
                                            className="form-control" 
                                            name="coverageAmount" 
                                            value={formData.coverageAmount} 
                                            onChange={handleChange} 
                                            required 
                                            min="10000" 
                                            placeholder="e.g. 500000"
                                        />
                                    </div>
                                    <small className="text-muted">Maximum insured declared payout value.</small>
                                </div>

                                <div className="mb-3">
                                    <label className="form-label fw-semibold small text-muted">Annual Premium (₹)</label>
                                    <div className="input-group">
                                        <span className="input-group-text">₹</span>
                                        <input 
                                            type="number" 
                                            className="form-control" 
                                            name="premium" 
                                            value={formData.premium} 
                                            onChange={handleChange} 
                                            required 
                                            min="1000" 
                                            placeholder="e.g. 12000"
                                        />
                                    </div>
                                    {formData.premium && (
                                        <small className="text-muted">
                                            Approx. ₹{Math.round(formData.premium / 12).toLocaleString('en-IN')}/month
                                        </small>
                                    )}
                                </div>

                                <div className="mb-4">
                                    <label className="form-label fw-semibold small text-muted">Term Duration (Years)</label>
                                    <select 
                                        className="form-select" 
                                        name="termYears" 
                                        value={formData.termYears} 
                                        onChange={handleChange}
                                    >
                                        <option value={1}>1 Year Policy</option>
                                        <option value={2}>2 Years Policy</option>
                                        <option value={3}>3 Years Policy</option>
                                        <option value={5}>5 Years Extended Protection</option>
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
                                            <span>Publishing Product...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span>Publish Insurance Plan</span>
                                            <span>&rarr;</span>
                                        </>
                                    )}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>

                {/* Policy Catalog Column */}
                <div className="col-lg-8">
                    <div className="card card-modern border-0">
                        <div className="card-header bg-white border-bottom p-3 p-md-4 d-flex justify-content-between align-items-center">
                            <div>
                                <h5 className="fw-bold mb-1">Published Policy Catalog</h5>
                                <p className="text-muted small mb-0">Underwriting tiers currently selectable by policyholders.</p>
                            </div>
                            <span className="badge bg-dark rounded-pill px-3 py-2 small">
                                {policies.length} Active Plans
                            </span>
                        </div>

                        <div className="card-body p-3 p-md-4">
                            {loading ? (
                                <div className="text-center py-5">
                                    <div className="spinner-border text-primary" role="status"></div>
                                    <p className="mt-2 text-muted small">Loading policy catalog...</p>
                                </div>
                            ) : policies.length === 0 ? (
                                <div className="text-center py-5">
                                    <span className="fs-1 d-block mb-3">🛡️</span>
                                    <h5 className="fw-bold text-dark">No policies created yet</h5>
                                    <p className="text-muted small mx-auto" style={{ maxWidth: '380px' }}>
                                        Use the form on the left to create and launch your first insurance policy tier.
                                    </p>
                                </div>
                            ) : (
                                <div className="row g-3">
                                    {policies.map(policy => (
                                        <div className="col-md-6" key={policy._id}>
                                            <div className="card h-100 border rounded-3 p-3 shadow-sm hover-lift d-flex flex-column">
                                                <div className="d-flex justify-content-between align-items-start mb-2">
                                                    <span className={`badge ${getTypeBadgeClass(policy.type)}`}>
                                                        {policy.type}
                                                    </span>
                                                    <span className="badge bg-light text-muted border small">
                                                        {policy.termYears} {policy.termYears === 1 ? 'Year' : 'Years'}
                                                    </span>
                                                </div>

                                                <h5 className="fw-bold text-dark mb-1">
                                                    {policy.policyName}
                                                </h5>

                                                <div className="my-3 p-3 bg-light rounded-3">
                                                    <span className="text-muted small fw-semibold text-uppercase d-block mb-1">Coverage Ceiling</span>
                                                    <h3 className="fw-bold text-primary mb-0">
                                                        ₹{policy.coverageAmount?.toLocaleString('en-IN')}
                                                    </h3>
                                                    <span className="small text-muted">Maximum sum insured</span>
                                                </div>

                                                <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
                                                    <span className="text-muted small">Annual Premium:</span>
                                                    <span className="fw-bold text-dark">
                                                        ₹{policy.premium?.toLocaleString('en-IN')} / year
                                                    </span>
                                                </div>

                                                <ul className="list-unstyled small text-muted mb-0 mt-auto">
                                                    <li className="mb-1 d-flex align-items-center gap-1">
                                                        <span className="text-success">✓</span> Instant 3D damage assessment mapping
                                                    </li>
                                                    <li className="mb-1 d-flex align-items-center gap-1">
                                                        <span className="text-success">✓</span> Cashless settlement network
                                                    </li>
                                                    <li className="d-flex align-items-center gap-1">
                                                        <span className="text-success">✓</span> Multi-wheeler & commercial eligible
                                                    </li>
                                                </ul>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ManagePolicies;
