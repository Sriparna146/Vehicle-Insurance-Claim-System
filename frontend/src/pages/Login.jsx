import { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../api/axiosInstance';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const { login } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const response = await api.post('/auth/login', { email, password });
            
            // Extract token and user from Express backend response
            const { token, user } = response.data;
            
            // Save to Context and LocalStorage
            login(token, user);

            // Role-based redirection
            if (user.role === 'admin') {
                navigate('/admin/dashboard');
            } else if (user.role === 'officer') {
                navigate('/officer/dashboard');
            } else {
                navigate('/customer/dashboard');
            }
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to login. Please verify your credentials.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="row justify-content-center align-items-center mt-4 mb-5">
            <div className="col-md-7 col-lg-5 col-xl-4">
                <div className="card shadow-sm border-0 rounded-4">
                    <div className="card-body p-4 p-md-5">
                        <div className="text-center mb-4">
                            <div className="d-inline-flex align-items-center justify-content-center bg-primary bg-opacity-10 text-primary rounded-circle p-3 mb-2">
                                <span className="fs-2">🛡️</span>
                            </div>
                            <h3 className="fw-bold mb-1">Welcome Back</h3>
                            <p className="text-muted small">
                                Sign in to access your claims, 3D damage inspections, and policies
                            </p>
                        </div>
                        
                        {error && (
                            <div className="alert alert-danger py-2 px-3 small rounded-3 d-flex align-items-center gap-2 mb-3">
                                <span>⚠️</span>
                                <div>{error}</div>
                            </div>
                        )}
                        
                        <form onSubmit={handleSubmit}>
                            <div className="mb-3">
                                <label className="form-label fw-semibold small text-muted">Email Address</label>
                                <input 
                                    type="email" 
                                    className="form-control form-control-lg fs-6" 
                                    placeholder="e.g. name@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required 
                                    autoComplete="email"
                                />
                            </div>
                            
                            <div className="mb-4">
                                <div className="d-flex justify-content-between align-items-center mb-1">
                                    <label className="form-label fw-semibold small text-muted mb-0">Password</label>
                                </div>
                                <input 
                                    type="password" 
                                    className="form-control form-control-lg fs-6" 
                                    placeholder="Enter your password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required 
                                    autoComplete="current-password"
                                />
                            </div>
                            
                            <button 
                                type="submit" 
                                className="btn btn-primary w-100 py-2 fw-bold shadow-sm d-flex align-items-center justify-content-center gap-2" 
                                disabled={loading}
                            >
                                {loading ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                                        <span>Authenticating...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Sign In</span>
                                        <span>&rarr;</span>
                                    </>
                                )}
                            </button>
                        </form>

                        <div className="alert alert-light border py-2 px-3 small text-muted mt-4 mb-3 d-flex align-items-center gap-2 rounded-3">
                            <span>🔐</span>
                            <span className="small">Officers and Admins log in using organizational credentials provisioned by management.</span>
                        </div>
                        
                        <div className="text-center pt-2 border-top">
                            <small className="text-muted">
                                Don't have a customer account?{' '}
                                <Link to="/register" className="fw-bold text-decoration-none text-primary">
                                    Register here
                                </Link>
                            </small>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
