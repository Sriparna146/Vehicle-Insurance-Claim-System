import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';

const NotificationBell = () => {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const dropdownRef = useRef(null);
    const navigate = useNavigate();

    // Fetch notifications
    const fetchNotifications = async () => {
        try {
            const res = await api.get('/notifications');
            setNotifications(res.data.notifications || []);
            setUnreadCount(res.data.unreadCount || 0);
        } catch (err) {
            console.error('Failed to fetch notifications:', err);
        }
    };

    // Auto-fetch on mount and poll every 30 seconds
    useEffect(() => {
        fetchNotifications();
        const interval = setInterval(fetchNotifications, 30000);
        return () => clearInterval(interval);
    }, []);

    // Close dropdown on click outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Mark single notification as read and navigate
    const handleNotificationClick = async (notif) => {
        try {
            if (!notif.isRead) {
                await api.put(`/notifications/${notif._id}/read`);
                setNotifications(prev => prev.map(n => n._id === notif._id ? { ...n, isRead: true } : n));
                setUnreadCount(prev => Math.max(0, prev - 1));
            }
            setIsOpen(false);
            if (notif.link) {
                navigate(notif.link);
            }
        } catch (err) {
            console.error('Error marking notification as read:', err);
        }
    };

    // Mark all as read
    const handleMarkAllRead = async () => {
        try {
            setLoading(true);
            await api.put('/notifications/mark-all-read');
            setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
            setUnreadCount(0);
        } catch (err) {
            console.error('Failed to mark all as read:', err);
        } finally {
            setLoading(false);
        }
    };

    // Delete single notification
    const handleDelete = async (e, id) => {
        e.stopPropagation();
        try {
            await api.delete(`/notifications/${id}`);
            const deleted = notifications.find(n => n._id === id);
            setNotifications(prev => prev.filter(n => n._id !== id));
            if (deleted && !deleted.isRead) {
                setUnreadCount(prev => Math.max(0, prev - 1));
            }
        } catch (err) {
            console.error('Failed to delete notification:', err);
        }
    };

    // Helpers for badge styling
    const getTypeBadgeClass = (type) => {
        switch (type) {
            case 'success': return 'bg-success';
            case 'danger': return 'bg-danger';
            case 'warning': return 'bg-warning text-dark';
            default: return 'bg-primary';
        }
    };

    // Format relative timestamp
    const formatTimeAgo = (dateStr) => {
        const date = new Date(dateStr);
        const diffInSeconds = Math.floor((new Date() - date) / 1000);
        if (diffInSeconds < 60) return 'Just now';
        const diffInMinutes = Math.floor(diffInSeconds / 60);
        if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
        const diffInHours = Math.floor(diffInMinutes / 60);
        if (diffInHours < 24) return `${diffInHours}h ago`;
        return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
    };

    return (
        <div className="position-relative me-3" ref={dropdownRef}>
            {/* Bell Button */}
            <button 
                type="button" 
                className="btn btn-outline-light btn-sm position-relative rounded-circle p-2 d-flex align-items-center justify-content-center shadow-none"
                style={{ width: '38px', height: '38px' }}
                onClick={() => setIsOpen(!isOpen)}
                aria-label="Notifications"
            >
                {/* Bell SVG */}
                <svg width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M8 16a2 2 0 0 0 2-2H6a2 2 0 0 0 2 2zM8 1.918l-.797.161A4.002 4.002 0 0 0 4 6c0 .628-.134 2.197-.459 3.742-.16.767-.376 1.566-.663 2.258h10.244c-.287-.692-.502-1.49-.663-2.258C12.134 8.197 12 6.628 12 6a4.002 4.002 0 0 0-3.203-3.92L8 1.917zM14.22 12c.223.447.481.801.78 1H1c.299-.199.557-.553.78-1C2.68 10.2 3 6.88 3 6c0-2.42 1.72-4.44 4.005-4.901a1 1 0 1 1 1.99 0A5.002 5.002 0 0 1 13 6c0 .88.32 4.2 1.22 6z"/>
                </svg>

                {/* Unread Counter Badge */}
                {unreadCount > 0 && (
                    <span 
                        className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger border border-light"
                        style={{ fontSize: '0.68rem', padding: '0.3em 0.55em' }}
                    >
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                )}
            </button>

            {/* Dropdown Menu */}
            {isOpen && (
                <div 
                    className="dropdown-menu dropdown-menu-end show shadow-lg border-0 p-0 position-absolute"
                    style={{ 
                        width: '360px', 
                        maxWidth: '90vw', 
                        right: 0, 
                        top: '46px', 
                        zIndex: 1100, 
                        borderRadius: '10px',
                        overflow: 'hidden'
                    }}
                >
                    {/* Header */}
                    <div className="d-flex justify-content-between align-items-center bg-dark text-white px-3 py-2 border-bottom">
                        <div className="d-flex align-items-center gap-2">
                            <span className="fw-bold small">Alerts & Notifications</span>
                            {unreadCount > 0 && (
                                <span className="badge bg-danger rounded-pill small" style={{ fontSize: '0.7rem' }}>
                                    {unreadCount} New
                                </span>
                            )}
                        </div>
                        {unreadCount > 0 && (
                            <button 
                                className="btn btn-link btn-sm text-info text-decoration-none p-0 small" 
                                style={{ fontSize: '0.75rem' }}
                                onClick={handleMarkAllRead}
                                disabled={loading}
                            >
                                Mark all read
                            </button>
                        )}
                    </div>

                    {/* Notifications List */}
                    <div style={{ maxHeight: '380px', overflowY: 'auto' }}>
                        {notifications.length === 0 ? (
                            <div className="text-center py-4 text-muted small">
                                <p className="mb-0">No notifications at this time.</p>
                            </div>
                        ) : (
                            notifications.map(notif => (
                                <div 
                                    key={notif._id}
                                    onClick={() => handleNotificationClick(notif)}
                                    className={`p-3 border-bottom d-flex align-items-start gap-2 position-relative cursor-pointer transition-all ${
                                        notif.isRead ? 'bg-white' : 'bg-light border-start border-4 border-primary'
                                    }`}
                                    style={{ cursor: 'pointer' }}
                                >
                                    {/* Type Indicator */}
                                    <span 
                                        className={`badge rounded-circle p-1 mt-1 flex-shrink-0 ${getTypeBadgeClass(notif.type)}`}
                                        style={{ width: '8px', height: '8px' }}
                                    ></span>

                                    {/* Message Text */}
                                    <div className="flex-grow-1 pe-2">
                                        <div className="d-flex justify-content-between align-items-center">
                                            <strong className="text-dark small d-block" style={{ fontSize: '0.82rem' }}>
                                                {notif.title}
                                            </strong>
                                            <small className="text-muted" style={{ fontSize: '0.7rem' }}>
                                                {formatTimeAgo(notif.createdAt)}
                                            </small>
                                        </div>
                                        <p className="mb-1 text-secondary small" style={{ fontSize: '0.78rem', lineHeight: '1.3' }}>
                                            {notif.message}
                                        </p>
                                        {notif.link && (
                                            <span className="text-primary fw-semibold small" style={{ fontSize: '0.72rem' }}>
                                                Tap to view &rarr;
                                            </span>
                                        )}
                                    </div>

                                    {/* Delete Button */}
                                    <button 
                                        type="button" 
                                        className="btn-close btn-sm flex-shrink-0 opacity-50 hover-opacity-100" 
                                        style={{ fontSize: '0.65rem' }}
                                        aria-label="Dismiss"
                                        onClick={(e) => handleDelete(e, notif._id)}
                                    ></button>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Footer */}
                    <div className="text-center py-2 bg-light border-top">
                        <small className="text-muted" style={{ fontSize: '0.72rem' }}>
                            Notifications update in real time
                        </small>
                    </div>
                </div>
            )}
        </div>
    );
};

export default NotificationBell;
