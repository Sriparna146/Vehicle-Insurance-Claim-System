import { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../api/axiosInstance';

const Register = () => {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        phone: '',
        address: ''
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const { login } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            // Public registration is strictly restricted to customers on both frontend and backend
            const response = await api.post('/auth/register', formData);
            
            // Auto-login the customer after successful registration
            const { token, user } = response.data;
            login(token, user);

            // Customers are always directed to the customer dashboard
            navigate('/customer/dashboard');

        } catch (err) {
            setError(err.response?.data?.error || 'Registration failed. Please check your details and try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="row justify-content-center mt-5 mb-5">
            <div className="col-md-7 col-lg-5">
                <div className="card shadow-sm border-0 rounded-4">
                    <div className="card-body p-4 p-md-5">
                        <div className="text-center mb-4">
                            <span className="fs-1">🛡️</span>
                            <h3 className="fw-bold mt-2 mb-1">Create Customer Account</h3>
                            <p className="text-muted small">
                                Register your vehicle, file claims, and track settlements in real time.
                            </p>
                        </div>
                        
                        {error && <div className="alert alert-danger py-2 small">{error}</div>}
                        
                        <form onSubmit={handleSubmit}>
                            <div className="mb-3">
                                <label className="form-label fw-semibold small">Full Name</label>
                                <input 
                                    type="text" 
                                    className="form-control" 
                                    name="name" 
                                    placeholder="e.g. John Doe"
                                    value={formData.name} 
                                    onChange={handleChange} 
                                    required 
                                />
                            </div>
                            
                            <div className="mb-3">
                                <label className="form-label fw-semibold small">Email Address</label>
                                <input 
                                    type="email" 
                                    className="form-control" 
                                    name="email" 
                                    placeholder="name@example.com"
                                    value={formData.email} 
                                    onChange={handleChange} 
                                    required 
                                />
                            </div>
                            
                            <div className="row mb-3">
                                <div className="col-md-6 mb-3 mb-md-0">
                                    <label className="form-label fw-semibold small">Password</label>
                                    <input 
                                        type="password" 
                                        className="form-control" 
                                        name="password" 
                                        placeholder="Min 6 characters"
                                        value={formData.password} 
                                        onChange={handleChange} 
                                        required 
                                        minLength="6" 
                                    />
                                </div>
                                <div className="col-md-6">
                                    <label className="form-label fw-semibold small">Phone Number</label>
                                    <input 
                                        type="tel" 
                                        className="form-control" 
                                        name="phone" 
                                        placeholder="+91 98765 43210"
                                        value={formData.phone} 
                                        onChange={handleChange} 
                                        required 
                                    />
                                </div>
                            </div>

                            <div className="mb-4">
                                <label className="form-label fw-semibold small">Residential Address</label>
                                <input 
                                    type="text" 
                                    className="form-control" 
                                    name="address" 
                                    placeholder="Street, City, State, PIN"
                                    value={formData.address} 
                                    onChange={handleChange} 
                                />
                            </div>

                            <div className="alert alert-light border py-2 px-3 small text-muted mb-4 d-flex align-items-center gap-2">
                                <span>🔒</span>
                                <span>Staff and surveyor accounts are strictly provisioned by authorized administrators.</span>
                            </div>
                            
                            <button type="submit" className="btn btn-primary w-100 py-2 fw-bold shadow-sm" disabled={loading}>
                                {loading ? 'Creating Customer Account...' : 'Register as Customer'}
                            </button>
                        </form>
                        
                        <div className="text-center mt-4 pt-2 border-top">
                            <small className="text-muted">
                                Already have an account? <Link to="/login" className="fw-bold text-decoration-none">Sign In here</Link>
                            </small>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Register;
