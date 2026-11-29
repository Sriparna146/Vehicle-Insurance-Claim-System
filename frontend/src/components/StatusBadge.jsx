const StatusBadge = ({ status }) => {
    const badgeColors = {
        'Submitted': 'bg-secondary',
        'Under Review': 'bg-info text-dark',
        'Assessment Completed': 'bg-primary',
        'Approved': 'bg-success',
        'Rejected': 'bg-danger',
        'Settled': 'bg-dark'
    };

    const colorClass = badgeColors[status] || 'bg-secondary';

    return (
        <span className={`badge ${colorClass}`}>{status}</span>
    );
};

export default StatusBadge;