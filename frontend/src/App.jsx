import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import Home from './pages/Home';
import Login from './pages/Login';       
import Register from './pages/Register';
import Dashboard from './pages/customer/Dashboard';
import Vehicles from './pages/customer/Vehicles';
import NewClaim from './pages/customer/NewClaim';
import OfficerDashboard from './pages/officer/OfficerDashboard';
import ClaimReview from './pages/officer/ClaimReview';
import AdminDashboard from './pages/admin/AdminDashboard';
import Settlements from './pages/admin/Settlements';
import ManagePolicies from './pages/admin/ManagePolicies';
import ManageStaff from './pages/admin/ManageStaff';

const Placeholder = ({ title }) => (
    <div className="container py-5 text-center">
        <h2>{title}</h2>
    </div>
);

function App() {
    const location = useLocation();
    const isHome = location.pathname === '/';

    return (
        <div className="d-flex flex-column min-vh-100 bg-light">
            <Navbar />
            <main className={isHome ? "flex-grow-1" : "container flex-grow-1 my-4"}>
                <ErrorBoundary>
                    <Routes>
                        {/* Public Routes */}
                        <Route path="/" element={<Home />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />
                        <Route path="/unauthorized" element={<Placeholder title="403 - Unauthorized Access" />} />

                        {/* Customer Routes */}
                        <Route path="/customer/*" element={
                            <ProtectedRoute allowedRoles={['customer']}>
                                <Routes>
                                    <Route path="dashboard" element={<Dashboard />} />
                                    <Route path="new-claim" element={<NewClaim />} />
                                    <Route path="vehicles" element={<Vehicles />} />
                                </Routes>
                            </ProtectedRoute>
                        } />

                        {/* Officer Routes */}
                        <Route path="/officer/*" element={
                            <ProtectedRoute allowedRoles={['officer']}>
                                <Routes>
                                    <Route path="dashboard" element={<OfficerDashboard />} />
                                    <Route path="review/:id" element={<ClaimReview />} />
                                </Routes>
                            </ProtectedRoute>
                        } />

                        {/* Admin Routes */}
                        <Route path="/admin/*" element={
                            <ProtectedRoute allowedRoles={['admin']}>
                                <Routes>
                                    <Route path="dashboard" element={<AdminDashboard />} />
                                    <Route path="settlements" element={<Settlements />} />
                                    <Route path="policies" element={<ManagePolicies />} />
                                    <Route path="staff" element={<ManageStaff />} />
                                </Routes>
                            </ProtectedRoute>
                        } />
                    </Routes>
                </ErrorBoundary>
            </main>
        </div>
    );
}

export default App;
