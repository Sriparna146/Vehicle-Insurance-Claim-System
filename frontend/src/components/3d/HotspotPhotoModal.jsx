const HotspotPhotoModal = ({ hotspot, onClose }) => {
    if (!hotspot || !hotspot.photoUrl) return null;

    const severityColors = {
        Severe: 'bg-danger text-white',
        Moderate: 'bg-warning text-dark',
        Minor: 'bg-success text-white'
    };

    const severityClass = severityColors[hotspot.severity] || 'bg-secondary text-white';

    return (
        <div 
            className="modal fade show d-block" 
            tabIndex="-1" 
            style={{ backgroundColor: 'rgba(0,0,0,0.75)', zIndex: 1150 }}
            onClick={onClose}
        >
            <div 
                className="modal-dialog modal-lg modal-dialog-centered" 
                onClick={(e) => e.stopPropagation()}
            >
                <div className="modal-content shadow-lg border-0 overflow-hidden">
                    {/* Header */}
                    <div className="modal-header bg-dark text-white py-3">
                        <div className="d-flex align-items-center gap-2">
                            <span style={{ fontSize: '1.2rem' }}>🔍</span>
                            <div>
                                <h5 className="modal-title mb-0 fw-bold">
                                    {hotspot.label || 'Vehicle Damage Zone'}
                                </h5>
                                <small className="text-secondary text-uppercase" style={{ fontSize: '0.72rem' }}>
                                    Zone: {hotspot.zone}
                                </small>
                            </div>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                            <span className={`badge rounded-pill px-3 py-1 ${severityClass}`} style={{ fontSize: '0.75rem' }}>
                                {hotspot.severity || 'Moderate'} Damage
                            </span>
                            <button 
                                type="button" 
                                className="btn-close btn-close-white" 
                                aria-label="Close" 
                                onClick={onClose}
                            ></button>
                        </div>
                    </div>

                    {/* Image Viewer */}
                    <div className="modal-body p-0 bg-black text-center position-relative">
                        <a href={hotspot.photoUrl} target="_blank" rel="noreferrer" title="Click to view full resolution image">
                            <img 
                                src={hotspot.photoUrl} 
                                alt={hotspot.label} 
                                className="img-fluid"
                                style={{ maxHeight: '480px', width: '100%', objectFit: 'contain' }}
                            />
                        </a>
                        <div 
                            className="position-absolute bottom-0 end-0 m-2 badge bg-dark bg-opacity-75 text-white"
                            style={{ fontSize: '0.7rem' }}
                        >
                            Click photo to open full resolution ↗
                        </div>
                    </div>

                    {/* Footer / Notes */}
                    <div className="modal-footer bg-light d-flex justify-content-between py-2">
                        <div className="text-secondary small">
                            {hotspot.description ? (
                                <span><strong>Description:</strong> {hotspot.description}</span>
                            ) : (
                                <span>Damage photo mapped to 3D hotspot coordinate.</span>
                            )}
                        </div>
                        <button type="button" className="btn btn-secondary btn-sm px-4" onClick={onClose}>
                            Close View
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default HotspotPhotoModal;
