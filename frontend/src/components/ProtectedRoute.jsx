import { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';

const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user, loading } = useContext(AuthContext);

    // If context is still checking local storage on refresh, show a loading state
    if (loading) {
        return <div className="text-center mt-5">Loading...</div>;
    }

    // If no user is logged in, redirect to the login page
    if (!user) {
        return <Navigate to="/login" replace />;
    }

    // If a user is logged in but doesn't have the required role for this specific route
    if (allowedRoles && !allowedRoles.includes(user.role)) {
        // Redirect to a generic unauthorized page or their respective home dashboard
        return <Navigate to="/unauthorized" replace />;
    }

    // If all checks pass, render the requested component
    return children;
};

export default ProtectedRoute;