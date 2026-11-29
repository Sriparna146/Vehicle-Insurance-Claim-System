import { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

const Navbar = () => {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleLogout = () => {
        logout(); // Clears context and local storage
        navigate('/login'); // Sends them back to the login screen
    };

    return (
        <nav className="navbar navbar-expand-lg navbar-dark bg-dark shadow-sm">
            <div className="container">
                {/* Brand Logo/Name */}
                <Link className="navbar-brand fw-bold d-flex align-items-center gap-2" to="/">
                    <span className="fs-5">🛡️</span>
                    <span>ClaimSystem</span>
                </Link>
                
                <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
                    <span className="navbar-toggler-icon"></span>
                </button>
                
                <div className="collapse navbar-collapse" id="navbarNav">
                    <ul className="navbar-nav me-auto">
                        {/* 1. Public Links */}
                        {!user && (
                            <>
                                <li className="nav-item">
                                    <Link className="nav-link" to="/login">Login</Link>
                                </li>
                                <li className="nav-item">
                                    <Link className="nav-link" to="/register">Register</Link>
                                </li>
                            </>
                        )}

                        {/* 2. Customer Links */}
                        {user?.role === 'customer' && (
                            <>
                                <li className="nav-item"><Link className="nav-link" to="/customer/dashboard">My Claims</Link></li>
                                <li className="nav-item"><Link className="nav-link" to="/customer/new-claim">File Claim</Link></li>
                                <li className="nav-item"><Link className="nav-link" to="/customer/vehicles">My Vehicles</Link></li>
                            </>
                        )}

                        {/* 3. Officer Links */}
                        {user?.role === 'officer' && (
                            <li className="nav-item">
                                <Link className="nav-link" to="/officer/dashboard">Assigned Claims</Link>
                            </li>
                        )}

                        {/* 4. Admin Links */}
                        {user?.role === 'admin' && (
                            <>
                                <li className="nav-item"><Link className="nav-link" to="/admin/dashboard">All Claims</Link></li>
                                <li className="nav-item"><Link className="nav-link" to="/admin/settlements">Settlements</Link></li>
                                <li className="nav-item"><Link className="nav-link" to="/admin/policies">Policies</Link></li>
                                <li className="nav-item"><Link className="nav-link" to="/admin/staff">Staff Provisioning</Link></li>
                            </>
                        )}
                    </ul>

                    {/* User Profile, Notifications & Logout */}
                    {user && (
                        <div className="d-flex align-items-center">
                            <NotificationBell />
                            <span className="text-light me-3 small">
                                Welcome, <strong>{user.name}</strong> <span className="badge bg-secondary ms-1">{user.role}</span>
                            </span>
                            <button className="btn btn-outline-danger btn-sm" onClick={handleLogout}>
                                Logout
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
