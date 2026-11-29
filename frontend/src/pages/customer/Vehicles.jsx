import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axiosInstance';

const Vehicles = () => {
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [formLoading, setFormLoading] = useState(false);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    
    // Form state
    const [formData, setFormData] = useState({
        registrationNumber: '',
        make: '',
        model: '',
        year: new Date().getFullYear(),
        type: '4-Wheeler'
    });

    useEffect(() => {
        fetchVehicles();
    }, []);

    const fetchVehicles = async () => {
        try {
            const response = await api.get('/vehicles');
            setVehicles(response.data.vehicles || []);
        } catch (err) {
            setError('Failed to load registered vehicles.');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleTypeSelect = (type) => {
        setFormData({ ...formData, type });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormLoading(true);
        setError('');
        setSuccessMessage('');

        try {
            const response = await api.post('/vehicles', formData);
            setVehicles([response.data.vehicle, ...vehicles]);
            setFormData({
                registrationNumber: '',
                make: '',
                model: '',
                year: new Date().getFullYear(),
                type: '4-Wheeler'
            });
            setSuccessMessage(`Vehicle ${response.data.vehicle.registrationNumber} registered successfully!`);
            setTimeout(() => setSuccessMessage(''), 4000);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to add vehicle.');
        } finally {
            setFormLoading(false);
        }
    };

    const getVehicleIcon = (type) => {
        if (type === '2-Wheeler') return '🏍️';
        if (type === 'Commercial') return '🚛';
        return '🚗';
    };

    const getVehicleTypeBadgeClass = (type) => {
        if (type === '2-Wheeler') return 'badge-soft-primary';
        if (type === 'Commercial') return 'badge-soft-warning';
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
                            Vehicle Registry
                        </span>
                        <span className="text-light small fw-medium">• Active Asset Management</span>
                    </div>
                    <h2 className="fw-bold mb-1 text-white">My Registered Automobiles</h2>
                    <p className="text-light mb-0 small" style={{ color: '#cbd5e1' }}>
                        Manage your cars, two-wheelers, and commercial carriers for instant insurance claim coverage.
                    </p>
                </div>
                <Link to="/customer/new-claim" className="btn btn-primary px-4 py-2 fw-bold rounded-3 shadow-sm d-flex align-items-center gap-2">
                    <span>+</span>
                    <span>File Claim</span>
                </Link>
            </div>

            <div className="row g-4">
                {/* Registration Form Column */}
                <div className="col-lg-5">
                    <div className="card card-modern border-0">
                        <div className="card-header bg-white border-bottom p-3 p-md-4">
                            <h5 className="fw-bold mb-1">Add New Automobile</h5>
                            <p className="text-muted small mb-0">Register your vehicle to file damage assessments.</p>
                        </div>
                        <div className="card-body p-3 p-md-4">
                            {error && (
                                <div className="alert alert-danger py-2 px-3 small rounded-3 d-flex align-items-center gap-2 mb-3">
                                    <span>⚠️</span>
                                    <div>{error}</div>
                                </div>
                            )}

                            {successMessage && (
                                <div className="alert alert-success py-2 px-3 small rounded-3 d-flex align-items-center gap-2 mb-3">
                                    <span>✅</span>
                                    <div>{successMessage}</div>
                                </div>
                            )}

                            <form onSubmit={handleSubmit}>
                                {/* Vehicle Classification Selector */}
                                <div className="mb-3">
                                    <label className="form-label fw-semibold small text-muted">Vehicle Category</label>
                                    <div className="row g-2">
                                        {[
                                            { type: '4-Wheeler', icon: '🚗', title: '4-Wheeler' },
                                            { type: '2-Wheeler', icon: '🏍️', title: '2-Wheeler' },
                                            { type: 'Commercial', icon: '🚛', title: 'Commercial' }
                                        ].map(cat => (
                                            <div className="col-4" key={cat.type}>
                                                <button
                                                    type="button"
                                                    onClick={() => handleTypeSelect(cat.type)}
                                                    className={`btn w-100 py-2 text-center rounded-3 border ${
                                                        formData.type === cat.type 
                                                            ? 'btn-primary shadow-sm' 
                                                            : 'btn-outline-secondary bg-light'
                                                    }`}
                                                >
                                                    <span className="fs-5 d-block">{cat.icon}</span>
                                                    <span className="small fw-semibold">{cat.title}</span>
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Registration Number */}
                                <div className="mb-3">
                                    <label className="form-label fw-semibold small text-muted">
                                        Registration / License Plate Number
                                    </label>
                                    <input 
                                        type="text" 
                                        className="form-control font-monospace" 
                                        name="registrationNumber" 
                                        value={formData.registrationNumber} 
                                        onChange={handleChange} 
                                        required 
                                        placeholder="e.g. MH-02-CD-5678" 
                                        style={{ textTransform: 'uppercase' }}
                                    />
                                    <small className="text-muted">As printed on your Registration Certificate (RC).</small>
                                </div>

                                {/* Make & Model */}
                                <div className="row g-2 mb-3">
                                    <div className="col-6">
                                        <label className="form-label fw-semibold small text-muted">Make / Brand</label>
                                        <input 
                                            type="text" 
                                            className="form-control" 
                                            name="make" 
                                            value={formData.make} 
                                            onChange={handleChange} 
                                            required 
                                            placeholder="e.g. Hyundai" 
                                        />
                                    </div>
                                    <div className="col-6">
                                        <label className="form-label fw-semibold small text-muted">Model</label>
                                        <input 
                                            type="text" 
                                            className="form-control" 
                                            name="model" 
                                            value={formData.model} 
                                            onChange={handleChange} 
                                            required 
                                            placeholder="e.g. Creta" 
                                        />
                                    </div>
                                </div>

                                {/* Manufacturing Year */}
                                <div className="mb-4">
                                    <label className="form-label fw-semibold small text-muted">Manufacturing Year</label>
                                    <input 
                                        type="number" 
                                        className="form-control" 
                                        name="year" 
                                        value={formData.year} 
                                        onChange={handleChange} 
                                        required 
                                        min="1990" 
                                        max={new Date().getFullYear()} 
                                    />
                                </div>

                                <button 
                                    type="submit" 
                                    className="btn btn-primary w-100 py-2 fw-bold rounded-3 shadow-sm d-flex align-items-center justify-content-center gap-2" 
                                    disabled={formLoading}
                                >
                                    {formLoading ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm" role="status"></span>
                                            <span>Adding Vehicle...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span>Add Vehicle to Fleet</span>
                                            <span>&rarr;</span>
                                        </>
                                    )}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>

                {/* Registered Vehicles Column */}
                <div className="col-lg-7">
                    <div className="card card-modern border-0">
                        <div className="card-header bg-white border-bottom p-3 p-md-4 d-flex justify-content-between align-items-center">
                            <div>
                                <h5 className="fw-bold mb-1">Your Vehicle Fleet</h5>
                                <p className="text-muted small mb-0">Active assets registered under your profile.</p>
                            </div>
                            <span className="badge bg-dark rounded-pill px-3 py-2 small">
                                {vehicles.length} {vehicles.length === 1 ? 'Vehicle' : 'Vehicles'}
                            </span>
                        </div>

                        <div className="card-body p-3 p-md-4">
                            {loading ? (
                                <div className="text-center py-5">
                                    <div className="spinner-border text-primary" role="status"></div>
                                    <p className="mt-2 text-muted small">Loading fleet records...</p>
                                </div>
                            ) : vehicles.length === 0 ? (
                                <div className="text-center py-5">
                                    <span className="fs-1 d-block mb-3">🚘</span>
                                    <h5 className="fw-bold">No vehicles registered</h5>
                                    <p className="text-muted small mx-auto" style={{ maxWidth: '380px' }}>
                                        Add your first vehicle using the form on the left. Once registered, you can file instant insurance claims for it.
                                    </p>
                                </div>
                            ) : (
                                <div className="row g-3">
                                    {vehicles.map(vehicle => (
                                        <div className="col-md-6" key={vehicle._id}>
                                            <div className="card h-100 border rounded-3 p-3 shadow-sm hover-lift">
                                                <div className="d-flex justify-content-between align-items-start mb-2">
                                                    <span className="fs-3">{getVehicleIcon(vehicle.type)}</span>
                                                    <span className={`badge ${getVehicleTypeBadgeClass(vehicle.type)}`}>
                                                        {vehicle.type}
                                                    </span>
                                                </div>

                                                <h5 className="fw-bold text-dark mb-1">
                                                    {vehicle.make} {vehicle.model}
                                                </h5>

                                                <div className="mb-3">
                                                    <span className="plate-badge">
                                                        {vehicle.registrationNumber}
                                                    </span>
                                                </div>

                                                <div className="text-muted small mb-3 border-top pt-2">
                                                    <div className="d-flex justify-content-between mb-1">
                                                        <span>Model Year:</span>
                                                        <strong className="text-dark">{vehicle.year}</strong>
                                                    </div>
                                                    <div className="d-flex justify-content-between">
                                                        <span>Coverage:</span>
                                                        <span className="text-success fw-semibold">Active Policy Eligible</span>
                                                    </div>
                                                </div>

                                                <Link 
                                                    to="/customer/new-claim" 
                                                    className="btn btn-outline-primary btn-sm w-100 fw-semibold rounded-2 mt-auto"
                                                >
                                                    File Claim for This &rarr;
                                                </Link>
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

export default Vehicles;
