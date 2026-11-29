const Notification = require('../models/Notification');
const ExpressError = require('../utils/ExpressError');

// Fetch user's in-app notifications
exports.getMyNotifications = async (req, res, next) => {
    try {
        const notifications = await Notification.find({ recipient: req.user.id })
            .sort({ createdAt: -1 })
            .limit(40);

        const unreadCount = await Notification.countDocuments({ 
            recipient: req.user.id, 
            isRead: false 
        });

        res.status(200).json({
            success: true,
            unreadCount,
            notifications
        });
    } catch (error) {
        next(error);
    }
};

// Mark a single notification as read
exports.markAsRead = async (req, res, next) => {
    try {
        const notification = await Notification.findOneAndUpdate(
            { _id: req.params.id, recipient: req.user.id },
            { isRead: true },
            { new: true }
        );

        if (!notification) {
            return next(new ExpressError(404, 'Notification not found'));
        }

        const unreadCount = await Notification.countDocuments({ 
            recipient: req.user.id, 
            isRead: false 
        });

        res.status(200).json({
            success: true,
            notification,
            unreadCount
        });
    } catch (error) {
        next(error);
    }
};

// Mark all user notifications as read
exports.markAllAsRead = async (req, res, next) => {
    try {
        await Notification.updateMany(
            { recipient: req.user.id, isRead: false },
            { isRead: true }
        );

        res.status(200).json({
            success: true,
            message: 'All notifications marked as read',
            unreadCount: 0
        });
    } catch (error) {
        next(error);
    }
};

// Delete a single notification
exports.deleteNotification = async (req, res, next) => {
    try {
        const notification = await Notification.findOneAndDelete({
            _id: req.params.id,
            recipient: req.user.id
        });

        if (!notification) {
            return next(new ExpressError(404, 'Notification not found'));
        }

        const unreadCount = await Notification.countDocuments({ 
            recipient: req.user.id, 
            isRead: false 
        });

        res.status(200).json({
            success: true,
            message: 'Notification removed',
            unreadCount
        });
    } catch (error) {
        next(error);
    }
};
