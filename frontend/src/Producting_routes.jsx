import { Navigate, Outlet } from 'react-router-dom';

export const Producting_routes = () => {
    // Check if user is authenticated (token or stored user object)
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    const isAuthenticated = Boolean(token || user);

    if (!isAuthenticated) {
        return <Navigate to="/" replace={true} />;
    }

    return <Outlet />;
};
