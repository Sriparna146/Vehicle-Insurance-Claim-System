import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import VehicleInspectionCanvas from '../components/3d/VehicleInspectionCanvas';
import HotspotPhotoModal from '../components/3d/HotspotPhotoModal';
import ErrorBoundary from '../components/ErrorBoundary';

const SAMPLE_DEMO_HOTSPOTS = {
    '2-Wheeler': [
        {
            zone: 'tank',
            label: 'Fuel Tank & Frame',
            severity: 'Moderate',
            description: 'Deep dent on right tank flank from side collision',
            photoUrl: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=800&q=80'
        },
        {
            zone: 'front',
            label: 'Front Wheel & Disc Brake',
            severity: 'Minor',
            description: 'Scratches on front mudguard and wheel rim decal',
            photoUrl: 'https://images.unsplash.com/photo-1568772585407-9361f9bf3a87?auto=format&fit=crop&w=800&q=80'
        }
    ],
    '4-Wheeler': [
        {
            zone: 'front',
            label: 'Front Bumper & Headlights',
            severity: 'Severe',
            description: 'Crack on front bumper apron and left LED headlight housing',
            photoUrl: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?auto=format&fit=crop&w=800&q=80'
        },
        {
            zone: 'left',
            label: 'Driver Door & Mirror',
            severity: 'Moderate',
            description: 'Side swipe scrape along driver side door panel',
            photoUrl: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80'
        }
    ],
    'Commercial': [
        {
            zone: 'front',
            label: 'Front Cab & Bumper',
            severity: 'Moderate',
            description: 'Lower bumper apron damage and fog light lens crack',
            photoUrl: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=800&q=80'
        },
        {
            zone: 'left',
            label: 'Driver Side Body',
            severity: 'Minor',
            description: 'Scrape on cargo side panel',
            photoUrl: 'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=800&q=80'
        }
    ]
};

const Home = () => {
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();
    const [demoVehicleType, setDemoVehicleType] = useState('4-Wheeler');
    const [selectedHotspot, setSelectedHotspot] = useState(null);
    const [activeModalPhoto, setActiveModalPhoto] = useState(null);

    const getDashboardRoute = () => {
        if (!user) return '/login';
        if (user.role === 'admin') return '/admin/dashboard';
        if (user.role === 'officer') return '/officer/dashboard';
        return '/customer/dashboard';
    };

    return (
        <div className="home-page">
            {/* 1. HERO SECTION */}
            <section 
                className="py-5 text-white position-relative overflow-hidden"
                style={{
                    background: 'radial-gradient(circle at 80% 20%, #3a322e 0%, #26211f 45%, #181514 100%)',
                    borderBottom: '1px solid rgba(204, 153, 127, 0.2)'
                }}
            >
                {/* Background Ambient Glows */}
                <div 
                    className="position-absolute top-0 end-0 rounded-circle"
                    style={{
                        width: '500px',
                        height: '500px',
                        background: 'radial-gradient(circle, rgba(204, 153, 127, 0.2) 0%, transparent 70%)',
                        filter: 'blur(50px)',
                        pointerEvents: 'none'
                    }}
                />
                <div 
                    className="position-absolute bottom-0 start-0 rounded-circle"
                    style={{
                        width: '400px',
                        height: '400px',
                        background: 'radial-gradient(circle, rgba(165, 165, 140, 0.2) 0%, transparent 70%)',
                        filter: 'blur(60px)',
                        pointerEvents: 'none'
                    }}
                />

                <div className="container position-relative py-lg-4">
                    <div className="row align-items-center g-5">
                        <div className="col-lg-7">
                            {/* Pill Badge */}
                            <div className="d-inline-flex align-items-center gap-2 px-3 py-1 rounded-pill mb-3 small fw-semibold" style={{ backgroundColor: 'rgba(204, 153, 127, 0.15)', border: '1px solid rgba(204, 153, 127, 0.35)', color: '#ecdcd1' }}>
                                <span>🚀 Next-Gen InsurTech Platform</span>
                                <span className="badge rounded-pill px-2" style={{ backgroundColor: '#cc997f', color: '#ffffff' }}>v2.5</span>
                            </div>

                            <h1 className="display-4 fw-extrabold text-white mb-3" style={{ lineHeight: '1.15', letterSpacing: '-0.5px' }}>
                                Instant Vehicle Claims with <span className="text-transparent bg-clip-text" style={{ background: 'linear-gradient(90deg, #f3ddd0, #cc997f, #ddbea9)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Interactive 3D Inspection</span>
                            </h1>

                            <p className="lead text-light text-opacity-75 mb-4" style={{ fontSize: '1.15rem', maxWidth: '620px', color: '#ecdcd1' }}>
                                Transform accident reporting. Map damage photos directly onto high-detail 3D models (2-Wheelers, 4-Wheelers & Commercial vehicles), trace real-time status journeys, and detect fraud with intelligent risk heuristics.
                            </p>

                            {/* CTA Action Buttons */}
                            <div className="d-flex flex-wrap gap-3 mb-4">
                                {user ? (
                                    <>
                                        <Link to={getDashboardRoute()} className="btn btn-primary btn-lg px-4 fw-bold shadow-sm d-flex align-items-center gap-2">
                                            <span>Go to {user.role.toUpperCase()} Dashboard</span>
                                            <span>→</span>
                                        </Link>
                                        {user.role === 'customer' && (
                                            <Link to="/customer/new-claim" className="btn btn-success btn-lg px-4 fw-bold shadow-sm d-flex align-items-center gap-2">
                                                <span>+ File New Claim</span>
                                            </Link>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        <Link to="/register" className="btn btn-primary btn-lg px-4 fw-bold shadow-sm d-flex align-items-center gap-2">
                                            <span>Get Started Free</span>
                                            <span>→</span>
                                        </Link>
                                        <Link to="/login" className="btn btn-outline-light btn-lg px-4 fw-semibold" style={{ borderColor: 'rgba(236, 220, 209, 0.4)', color: '#fff2e6' }}>
                                            Sign In to Portal
                                        </Link>
                                    </>
                                )}
                                <a href="#live-3d-demo" className="btn btn-link text-decoration-none d-flex align-items-center gap-1" style={{ color: '#ddbea9' }}>
                                    <span>Try 3D Demo Below</span>
                                    <span>↓</span>
                                </a>
                            </div>

                            {/* Trust KPI Counters */}
                            <div className="row g-3 pt-3 border-top" style={{ borderColor: 'rgba(204, 153, 127, 0.25) !important' }}>
                                <div className="col-4 col-sm-3">
                                    <div className="fw-bold fs-4 text-white">⚡ &lt; 24h</div>
                                    <small className="text-muted" style={{ fontSize: '0.78rem', color: '#ddbea9' }}>Fast Settlements</small>
                                </div>
                                <div className="col-4 col-sm-3">
                                    <div className="fw-bold fs-4" style={{ color: '#cc997f' }}>🛡️ 99.4%</div>
                                    <small className="text-muted" style={{ fontSize: '0.78rem', color: '#ddbea9' }}>Fraud Detection</small>
                                </div>
                                <div className="col-4 col-sm-3">
                                    <div className="fw-bold fs-4" style={{ color: '#a5a58c' }}>3D</div>
                                    <small className="text-muted" style={{ fontSize: '0.78rem', color: '#ddbea9' }}>Multi-Class Models</small>
                                </div>
                                <div className="col-4 col-sm-3 d-none d-sm-block">
                                    <div className="fw-bold fs-4" style={{ color: '#ddbea9' }}>⭐ 4.9/5</div>
                                    <small className="text-muted" style={{ fontSize: '0.78rem', color: '#ddbea9' }}>Policyholder Trust</small>
                                </div>
                            </div>
                        </div>

                        {/* Hero Graphic Card */}
                        <div className="col-lg-5">
                            <div className="card bg-dark bg-opacity-75 border border-secondary border-opacity-50 shadow-lg text-white rounded-4 overflow-hidden">
                                <div className="card-header bg-black bg-opacity-50 border-bottom border-secondary border-opacity-25 d-flex justify-content-between align-items-center py-2 px-3">
                                    <div className="d-flex align-items-center gap-2">
                                        <span className="badge bg-danger rounded-circle p-1"> </span>
                                        <span className="badge bg-warning rounded-circle p-1"> </span>
                                        <span className="badge bg-success rounded-circle p-1"> </span>
                                        <span className="small text-muted ms-2">Live Inspection Stream</span>
                                    </div>
                                    <span className="badge bg-success bg-opacity-25 text-success border border-success border-opacity-50">Active</span>
                                </div>
                                <div className="card-body p-4">
                                    <div className="d-flex align-items-center justify-content-between mb-3">
                                        <div>
                                            <span className="text-muted small">Active Claim Inspection</span>
                                            <h5 className="mb-0 fw-bold">CLM-982410-HR</h5>
                                        </div>
                                        <span className="badge bg-primary px-3 py-2 rounded-pill">Under Review</span>
                                    </div>

                                    {/* Mini Simulated Lifecycle Stepper */}
                                    <div className="bg-black bg-opacity-40 p-3 rounded-3 mb-3 border border-secondary border-opacity-25">
                                        <div className="d-flex justify-content-between small text-muted mb-1">
                                            <span>Submitted</span>
                                            <span className="text-primary fw-bold">Under Review</span>
                                            <span>Approved</span>
                                            <span>Settled</span>
                                        </div>
                                        <div className="progress" style={{ height: '6px' }}>
                                            <div className="progress-bar bg-primary" role="progressbar" style={{ width: '50%' }}></div>
                                        </div>
                                    </div>

                                    {/* Mini Feature Highlights */}
                                    <div className="vstack gap-2">
                                        <div className="d-flex align-items-center gap-2 p-2 rounded bg-light bg-opacity-10 small">
                                            <span className="fs-6">📍</span>
                                            <span className="flex-grow-1">3D Hotspot Damage Mapped</span>
                                            <span className="badge bg-success">2 Photos</span>
                                        </div>
                                        <div className="d-flex align-items-center gap-2 p-2 rounded bg-light bg-opacity-10 small">
                                            <span className="fs-6">🛡️</span>
                                            <span className="flex-grow-1">Fraud Risk Engine Score</span>
                                            <span className="badge bg-success bg-opacity-25 text-success">Low (10/100)</span>
                                        </div>
                                        <div className="d-flex align-items-center gap-2 p-2 rounded bg-light bg-opacity-10 small">
                                            <span className="fs-6">🔔</span>
                                            <span className="flex-grow-1">In-App & Email Notifications</span>
                                            <span className="badge bg-info bg-opacity-25 text-info">Dispatched</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. LIVE INTERACTIVE 3D INSPECTION PLAYGROUND */}
            <section id="live-3d-demo" className="py-5 bg-white border-bottom">
                <div className="container py-3">
                    <div className="text-center max-w-700 mx-auto mb-4">
                        <span className="badge bg-primary bg-opacity-10 text-primary px-3 py-1 rounded-pill fw-semibold mb-2">
                            Interactive Feature Spotlight
                        </span>
                        <h2 className="fw-bold mb-2">Experience 3D Spatial Vehicle Inspection</h2>
                        <p className="text-muted">
                            Rotate the 3D model 360°, switch between vehicle classes, and click any numbered pin or 📷 photo hotspot to retrieve mapped damage photos with millimeter precision.
                        </p>

                        {/* Vehicle Switcher Bar */}
                        <div className="btn-group shadow-sm mt-2" role="group" aria-label="Vehicle Switcher">
                            <button 
                                type="button" 
                                className={`btn ${demoVehicleType === '2-Wheeler' ? 'btn-primary fw-bold' : 'btn-outline-primary'}`}
                                onClick={() => { setDemoVehicleType('2-Wheeler'); setSelectedHotspot(null); }}
                            >
                                🏍️ Commuter Motorcycle
                            </button>
                            <button 
                                type="button" 
                                className={`btn ${demoVehicleType === '4-Wheeler' ? 'btn-primary fw-bold' : 'btn-outline-primary'}`}
                                onClick={() => { setDemoVehicleType('4-Wheeler'); setSelectedHotspot(null); }}
                            >
                                🚗 Modern Hatchback
                            </button>
                            <button 
                                type="button" 
                                className={`btn ${demoVehicleType === 'Commercial' ? 'btn-primary fw-bold' : 'btn-outline-primary'}`}
                                onClick={() => { setDemoVehicleType('Commercial'); setSelectedHotspot(null); }}
                            >
                                🚌 Luxury Coach Bus
                            </button>
                        </div>
                    </div>

                    {/* 3D Canvas Container */}
                    <div className="row justify-content-center">
                        <div className="col-lg-10">
                            <ErrorBoundary title="3D Digital Twin Inspection Temporarily Unavailable">
                                <VehicleInspectionCanvas 
                                    vehicleType={demoVehicleType}
                                    damageHotspots={SAMPLE_DEMO_HOTSPOTS[demoVehicleType] || []}
                                    selectedZone={selectedHotspot}
                                    allowMapping={false}
                                    onSelectHotspot={(zone, data) => {
                                        setSelectedHotspot(zone);
                                        if (data?.photoUrl) {
                                            setActiveModalPhoto(data);
                                        }
                                    }}
                                />
                            </ErrorBoundary>
                        </div>
                    </div>
                </div>
            </section>

            {/* 3. FIVE CORE PLATFORM PILLARS */}
            <section className="py-5 bg-light border-bottom">
                <div className="container py-3">
                    <div className="text-center mb-5">
                        <span className="badge bg-dark bg-opacity-10 text-dark px-3 py-1 rounded-pill fw-semibold mb-2">
                            Built for Complete Accuracy
                        </span>
                        <h2 className="fw-bold mb-2">Architected for Speed, Security & Trust</h2>
                        <p className="text-muted">Explore the five core technologies that power our end-to-end claim ecosystem.</p>
                    </div>

                    <div className="row g-4">
                        {/* Pillar 1 */}
                        <div className="col-md-6 col-lg-4">
                            <div className="card h-100 border-0 shadow-sm p-3 rounded-4 hover-lift">
                                <div className="card-body">
                                    <div className="d-inline-flex align-items-center justify-content-center bg-primary bg-opacity-10 text-primary rounded-3 p-3 mb-3 fs-3">
                                        📍
                                    </div>
                                    <h5 className="fw-bold mb-2">3D Spatial Damage Mapping</h5>
                                    <p className="text-muted small mb-0">
                                        Customers pinpoint damage by pinning photos to 3D vehicle hotspots. Survey officers orbit the model to inspect damage angles, severities, and high-resolution evidence.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Pillar 2 */}
                        <div className="col-md-6 col-lg-4">
                            <div className="card h-100 border-0 shadow-sm p-3 rounded-4 hover-lift">
                                <div className="card-body">
                                    <div className="d-inline-flex align-items-center justify-content-center bg-success bg-opacity-10 text-success rounded-3 p-3 mb-3 fs-3">
                                        📊
                                    </div>
                                    <h5 className="fw-bold mb-2">Auditable Lifecycle Timeline</h5>
                                    <p className="text-muted small mb-0">
                                        Track claims from <em>Submitted</em> ➔ <em>Under Review</em> ➔ <em>Approved</em> ➔ <em>Settled</em>. Every decision, assessment amount, and officer note is logged to an immutable ledger.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Pillar 3 */}
                        <div className="col-md-6 col-lg-4">
                            <div className="card h-100 border-0 shadow-sm p-3 rounded-4 hover-lift">
                                <div className="card-body">
                                    <div className="d-inline-flex align-items-center justify-content-center bg-danger bg-opacity-10 text-danger rounded-3 p-3 mb-3 fs-3">
                                        🛡️
                                    </div>
                                    <h5 className="fw-bold mb-2">Heuristic Fraud Detection</h5>
                                    <p className="text-muted small mb-0">
                                        Rule-based risk scoring running at point of submission. Detects duplicate vehicle claims, unusual filing frequencies, delayed reporting, and policy limit overruns automatically.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Pillar 4 */}
                        <div className="col-md-6 col-lg-4">
                            <div className="card h-100 border-0 shadow-sm p-3 rounded-4 hover-lift">
                                <div className="card-body">
                                    <div className="d-inline-flex align-items-center justify-content-center bg-warning bg-opacity-10 text-warning rounded-3 p-3 mb-3 fs-3">
                                        🔔
                                    </div>
                                    <h5 className="fw-bold mb-2">Automated Notifications</h5>
                                    <p className="text-muted small mb-0">
                                        Real-time in-app notification bell with unread count tracking paired with automated transactional HTML emails via NodeMailer for instant policyholder peace of mind.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Pillar 5 */}
                        <div className="col-md-6 col-lg-4">
                            <div className="card h-100 border-0 shadow-sm p-3 rounded-4 hover-lift">
                                <div className="card-body">
                                    <div className="d-inline-flex align-items-center justify-content-center bg-info bg-opacity-10 text-info rounded-3 p-3 mb-3 fs-3">
                                        🔐
                                    </div>
                                    <h5 className="fw-bold mb-2">Role-Based Access Control</h5>
                                    <p className="text-muted small mb-0">
                                        Strict JWT authorization and role separation for Customers, Survey Officers, and System Administrators, ensuring zero unauthorized state jumps or data breaches.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Pillar 6 */}
                        <div className="col-md-6 col-lg-4">
                            <div className="card h-100 border-0 shadow-sm p-3 rounded-4 hover-lift">
                                <div className="card-body">
                                    <div className="d-inline-flex align-items-center justify-content-center bg-secondary bg-opacity-10 text-dark rounded-3 p-3 mb-3 fs-3">
                                        ⚡
                                    </div>
                                    <h5 className="fw-bold mb-2">Cloudinary Media Pipeline</h5>
                                    <p className="text-muted small mb-0">
                                        Instant upload and CDN storage for Registration Certificates (RC), Driving Licenses, and multi-angle damage photographs with thumbnail caching and secure signed delivery.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 4. THREE TAILORED USER PORTALS */}
            <section className="py-5 bg-white border-bottom">
                <div className="container py-3">
                    <div className="text-center mb-5">
                        <span className="badge bg-primary bg-opacity-10 text-primary px-3 py-1 rounded-pill fw-semibold mb-2">
                            Dedicated Experiences
                        </span>
                        <h2 className="fw-bold mb-2">Built for Every Stakeholder</h2>
                        <p className="text-muted">Choose your portal to experience dedicated tools designed for your specific workflow.</p>
                    </div>

                    <div className="row g-4">
                        {/* Customer Portal */}
                        <div className="col-lg-4">
                            <div className="card h-100 border border-2 border-primary border-opacity-25 rounded-4 shadow-sm p-3">
                                <div className="card-body d-flex flex-column">
                                    <div className="d-flex align-items-center justify-content-between mb-3">
                                        <span className="fs-1">👤</span>
                                        <span className="badge bg-primary">Policyholders</span>
                                    </div>
                                    <h4 className="fw-bold mb-2">Customer Portal</h4>
                                    <p className="text-muted small mb-4">
                                        File claims in minutes, map damage onto 3D vehicles, upload RC and driving license documents, and monitor payout progress live.
                                    </p>
                                    <ul className="list-unstyled small text-muted vstack gap-2 mb-4 flex-grow-1">
                                        <li>✓ Multi-vehicle registration (2W, 4W, Commercial)</li>
                                        <li>✓ Point-and-click 3D damage zone mapping</li>
                                        <li>✓ Interactive timeline tracking & status modal</li>
                                        <li>✓ Instant in-app notification alerts</li>
                                    </ul>
                                    <Link to={user?.role === 'customer' ? "/customer/dashboard" : "/login"} className="btn btn-outline-primary fw-bold w-100 mt-auto">
                                        {user?.role === 'customer' ? "Go to Dashboard" : "Enter Customer Portal"}
                                    </Link>
                                </div>
                            </div>
                        </div>

                        {/* Officer Portal */}
                        <div className="col-lg-4">
                            <div className="card h-100 border border-2 border-warning border-opacity-25 rounded-4 shadow-sm p-3">
                                <div className="card-body d-flex flex-column">
                                    <div className="d-flex align-items-center justify-content-between mb-3">
                                        <span className="fs-1">🔍</span>
                                        <span className="badge bg-warning text-dark">Surveyors</span>
                                    </div>
                                    <h4 className="fw-bold mb-2">Officer Survey Desk</h4>
                                    <p className="text-muted small mb-4">
                                        Inspect assigned claims using full 360° 3D orbital inspection, review mapped photos, evaluate repair estimates, and record formal decisions.
                                    </p>
                                    <ul className="list-unstyled small text-muted vstack gap-2 mb-4 flex-grow-1">
                                        <li>✓ Assigned claim queue & priority sorting</li>
                                        <li>✓ Hotspot-driven damage photo examination</li>
                                        <li>✓ Fraud risk breakdown & advisory meter</li>
                                        <li>✓ Direct approval / rejection decisioning</li>
                                    </ul>
                                    <Link to={user?.role === 'officer' ? "/officer/dashboard" : "/login"} className="btn btn-outline-warning text-dark fw-bold w-100 mt-auto">
                                        {user?.role === 'officer' ? "Go to Officer Queue" : "Enter Officer Portal"}
                                    </Link>
                                </div>
                            </div>
                        </div>

                        {/* Admin Portal */}
                        <div className="col-lg-4">
                            <div className="card h-100 border border-2 border-danger border-opacity-25 rounded-4 shadow-sm p-3">
                                <div className="card-body d-flex flex-column">
                                    <div className="d-flex align-items-center justify-content-between mb-3">
                                        <span className="fs-1">🛡️</span>
                                        <span className="badge bg-danger">Administration</span>
                                    </div>
                                    <h4 className="fw-bold mb-2">Admin Command Center</h4>
                                    <p className="text-muted small mb-4">
                                        Oversee system-wide claims, assign field survey officers, review high-risk fraud alerts, configure policy catalogs, and disburse settlements.
                                    </p>
                                    <ul className="list-unstyled small text-muted vstack gap-2 mb-4 flex-grow-1">
                                        <li>✓ Comprehensive claims master table & filtering</li>
                                        <li>✓ Surveyor assignment & workload balancing</li>
                                        <li>✓ Final settlement authorization & payout</li>
                                        <li>✓ Insurance policy catalog management</li>
                                    </ul>
                                    <Link to={user?.role === 'admin' ? "/admin/dashboard" : "/login"} className="btn btn-outline-danger fw-bold w-100 mt-auto">
                                        {user?.role === 'admin' ? "Go to Admin Center" : "Enter Admin Portal"}
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 5. HOW IT WORKS: 4-STEP CLAIM JOURNEY */}
            <section className="py-5 bg-light border-bottom">
                <div className="container py-3">
                    <div className="text-center mb-5">
                        <span className="badge bg-dark bg-opacity-10 text-dark px-3 py-1 rounded-pill fw-semibold mb-2">
                            End-to-End Workflow
                        </span>
                        <h2 className="fw-bold mb-2">How It Works in 4 Simple Steps</h2>
                        <p className="text-muted">A clear, transparent lifecycle for every vehicle incident.</p>
                    </div>

                    <div className="row g-4">
                        <div className="col-md-3">
                            <div className="card h-100 border-0 shadow-sm p-3 text-center rounded-4">
                                <div className="card-body">
                                    <div className="badge bg-primary rounded-circle p-3 fs-4 mb-3" style={{ width: '60px', height: '60px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                                        1
                                    </div>
                                    <h6 className="fw-bold mb-2">Submit & Map 3D</h6>
                                    <p className="small text-muted mb-0">Upload documents and link damage photos directly to the 3D vehicle model hotspots.</p>
                                </div>
                            </div>
                        </div>

                        <div className="col-md-3">
                            <div className="card h-100 border-0 shadow-sm p-3 text-center rounded-4">
                                <div className="card-body">
                                    <div className="badge bg-warning text-dark rounded-circle p-3 fs-4 mb-3" style={{ width: '60px', height: '60px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                                        2
                                    </div>
                                    <h6 className="fw-bold mb-2">Automated Risk Check</h6>
                                    <p className="small text-muted mb-0">Our heuristic engine analyzes duplicate claims, policy coverage ratios, and filing patterns.</p>
                                </div>
                            </div>
                        </div>

                        <div className="col-md-3">
                            <div className="card h-100 border-0 shadow-sm p-3 text-center rounded-4">
                                <div className="card-body">
                                    <div className="badge bg-info text-white rounded-circle p-3 fs-4 mb-3" style={{ width: '60px', height: '60px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                                        3
                                    </div>
                                    <h6 className="fw-bold mb-2">Officer Assessment</h6>
                                    <p className="small text-muted mb-0">Assigned surveyor orbits the 3D model, reviews evidence photos, and sets repair estimates.</p>
                                </div>
                            </div>
                        </div>

                        <div className="col-md-3">
                            <div className="card h-100 border-0 shadow-sm p-3 text-center rounded-4">
                                <div className="card-body">
                                    <div className="badge bg-success rounded-circle p-3 fs-4 mb-3" style={{ width: '60px', height: '60px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                                        4
                                    </div>
                                    <h6 className="fw-bold mb-2">Settlement & Payout</h6>
                                    <p className="small text-muted mb-0">Admin approves final settlement and notifies the policyholder via in-app alerts and email.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 6. CALL TO ACTION BANNER */}
            <section 
                className="py-5 text-white text-center position-relative overflow-hidden"
                style={{ background: 'linear-gradient(135deg, #24201e 0%, #302a27 50%, #3d3530 100%)', borderTop: '1px solid rgba(204, 153, 127, 0.25)' }}
            >
                <div className="container py-4 position-relative">
                    <h2 className="display-6 fw-bold mb-3" style={{ color: '#ffffff' }}>Ready to Experience Modern Motor Insurance?</h2>
                    <p className="lead text-light text-opacity-75 mb-4 mx-auto" style={{ maxWidth: '600px', color: '#ecdcd1' }}>
                        Join thousands of drivers, fleet operators, and survey officers managing claims with full 3D spatial transparency.
                    </p>
                    <div className="d-flex justify-content-center gap-3">
                        <Link to={user ? getDashboardRoute() : "/register"} className="btn btn-primary btn-lg px-4 fw-bold shadow">
                            {user ? "Go to Dashboard →" : "Create Your Account →"}
                        </Link>
                        {!user && (
                            <Link to="/login" className="btn btn-outline-light btn-lg px-4" style={{ borderColor: 'rgba(236, 220, 209, 0.4)', color: '#fff2e6' }}>
                                Sign In
                            </Link>
                        )}
                    </div>
                </div>
            </section>

            {/* 7. MODERN FOOTER */}
            <footer className="py-4 border-top" style={{ backgroundColor: '#1d1918', borderColor: 'rgba(204, 153, 127, 0.2) !important', color: '#ecdcd1' }}>
                <div className="container">
                    <div className="row g-4 align-items-center">
                        <div className="col-md-6 text-center text-md-start">
                            <span className="fw-bold fs-5" style={{ color: '#cc997f' }}>ClaimSystem</span>
                            <span className="text-muted ms-2" style={{ color: '#ddbea9 !important' }}>| Next-Gen Vehicle Insurance Claim Platform</span>
                            <div className="small text-muted mt-1">
                                Secure JWT Authentication • 3D Spatial Hotspot Inspection • AI Fraud Engine
                            </div>
                        </div>
                        <div className="col-md-6 text-center text-md-end text-muted small">
                            <div>© {new Date().getFullYear()} Vehicle Insurance Claim System. All rights reserved.</div>
                            <div className="mt-1">
                                <span className="badge bg-secondary me-2">256-Bit SSL</span>
                                <span className="badge bg-secondary me-2">Cloudinary CDN</span>
                                <span className="badge bg-secondary">Three.js R3F</span>
                            </div>
                        </div>
                    </div>
                </div>
            </footer>

            {/* Damage Photo Modal Preview (if user clicks demo hotspot) */}
            <HotspotPhotoModal 
                hotspot={activeModalPhoto} 
                onClose={() => setActiveModalPhoto(null)} 
            />
        </div>
    );
};

export default Home;
