import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../api/axiosInstance';
import VehicleInspectionCanvas from '../../components/3d/VehicleInspectionCanvas';
import ErrorBoundary from '../../components/ErrorBoundary';

const ZONE_OPTIONS_BY_TYPE = {
    '2-Wheeler': [
        { key: 'front', label: 'Front Wheel & Fork' },
        { key: 'handlebar', label: 'Handlebars & Headlight' },
        { key: 'tank', label: 'Fuel Tank' },
        { key: 'seat', label: 'Seat & Chassis' },
        { key: 'left', label: 'Left Fairing / Guard' },
        { key: 'right', label: 'Right Fairing / Exhaust' },
        { key: 'rear', label: 'Rear Wheel & Tail' }
    ],
    '4-Wheeler': [
        { key: 'front', label: 'Front Bumper / Hood' },
        { key: 'rear', label: 'Rear Bumper / Trunk' },
        { key: 'left', label: 'Driver Side Door' },
        { key: 'right', label: 'Passenger Side Door' },
        { key: 'roof', label: 'Windshield & Roof' },
        { key: 'wheels', label: 'Wheels & Underbody' }
    ],
    'Commercial': [
        { key: 'front', label: 'Front Grille & Bumper' },
        { key: 'cab', label: 'Driver Cab & Windshield' },
        { key: 'left', label: 'Driver Side Door / Step' },
        { key: 'right', label: 'Passenger Door / Tank' },
        { key: 'cargo', label: 'Cargo Container Body' },
        { key: 'rear', label: 'Rear Loading Door' },
        { key: 'wheels', label: 'Heavy Axles & Wheels' }
    ]
};

const NewClaim = () => {
    const navigate = useNavigate();
    
    // Dropdown data states
    const [vehicles, setVehicles] = useState([]);
    const [policies, setPolicies] = useState([]);
    
    // Form data states
    const [textData, setTextData] = useState({
        vehicle: '',
        policy: '',
        insurancePurchaseDate: '',
        incidentDate: '',
        reason: 'Road Accidents',
        description: '',
        claimAmount: ''
    });
    
    // File states
    const [rcUpload, setRcUpload] = useState(null);
    const [licenseUpload, setLicenseUpload] = useState(null);
    const [insurancePolicyUpload, setInsurancePolicyUpload] = useState(null);
    const [damagePhotos, setDamagePhotos] = useState([]);
    
    // 3D Hotspot mappings
    const [hotspotAssignments, setHotspotAssignments] = useState([]);
    const [selected3DZone, setSelected3DZone] = useState('front');

    // UI states
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    // Fetch dropdown data on mount
    useEffect(() => {
        const fetchInitialData = async () => {
            try {
                const [vehicleRes, policyRes] = await Promise.all([
                    api.get('/vehicles'),
                    api.get('/policies')
                ]);
                setVehicles(vehicleRes.data.vehicles || []);
                setPolicies(policyRes.data.policies || []);
            } catch (err) {
                setError('Failed to load vehicles or policies. Please ensure you have added a vehicle first.');
            } finally {
                setLoading(false);
            }
        };
        fetchInitialData();
    }, []);

    // Get current vehicle type
    const currentVehicle = vehicles.find(v => v._id === textData.vehicle);
    const vehicleType = currentVehicle?.type || '4-Wheeler';
    const activeZoneOptions = ZONE_OPTIONS_BY_TYPE[vehicleType] || ZONE_OPTIONS_BY_TYPE['4-Wheeler'];

    const handleTextChange = (e) => {
        const { name, value } = e.target;
        setTextData({ ...textData, [name]: value });

        // If user changed vehicle, update default mappings to match that vehicle type
        if (name === 'vehicle' && damagePhotos.length > 0) {
            const v = vehicles.find(item => item._id === value);
            const vT = v?.type || '4-Wheeler';
            const zOpts = ZONE_OPTIONS_BY_TYPE[vT] || ZONE_OPTIONS_BY_TYPE['4-Wheeler'];
            
            setHotspotAssignments(prev => prev.map((item, idx) => {
                const newZ = zOpts[idx % zOpts.length];
                return {
                    ...item,
                    zone: newZ.key,
                    label: newZ.label
                };
            }));
            setSelected3DZone(zOpts[0]?.key || 'front');
        }
    };

    const handleDamagePhotosChange = (e) => {
        const files = Array.from(e.target.files);
        setDamagePhotos(files);

        // Pre-map uploaded photos to current vehicle's 3D zones
        const initialMappings = files.map((file, idx) => {
            const z = activeZoneOptions[idx % activeZoneOptions.length];
            return {
                photoIndex: idx,
                fileName: file.name,
                zone: z.key,
                label: z.label,
                severity: 'Moderate',
                description: `Damage captured in ${file.name}`
            };
        });
        setHotspotAssignments(initialMappings);
        if (activeZoneOptions.length > 0) {
            setSelected3DZone(activeZoneOptions[0].key);
        }
    };

    const handleZoneChange = (index, newZoneKey) => {
        const found = activeZoneOptions.find(z => z.key === newZoneKey);
        setHotspotAssignments(prev => prev.map((item, idx) => 
            idx === index 
                ? { ...item, zone: newZoneKey, label: found?.label || newZoneKey } 
                : item
        ));
        setSelected3DZone(newZoneKey);
    };

    const handleSeverityChange = (index, severity) => {
        setHotspotAssignments(prev => prev.map((item, idx) => 
            idx === index ? { ...item, severity } : item
        ));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSubmitting(true);

        if (!rcUpload || !licenseUpload || !insurancePolicyUpload || damagePhotos.length === 0) {
            setError('Please upload all required documents: Registration Certificate (RC), Driving License, Valid Insurance Purchase Document, and at least one Damage Photo.');
            setSubmitting(false);
            return;
        }

        // 1. Initialize FormData
        const formData = new FormData();

        // 2. Append text fields
        Object.keys(textData).forEach(key => {
            formData.append(key, textData[key]);
        });

        // 3. Append single files
        formData.append('rcUpload', rcUpload);
        formData.append('licenseUpload', licenseUpload);
        formData.append('insurancePolicyUpload', insurancePolicyUpload);

        // 4. Append multiple files
        Array.from(damagePhotos).forEach(file => {
            formData.append('damagePhotos', file);
        });

        // 5. Append 3D Hotspot mappings as JSON
        formData.append('hotspotMappings', JSON.stringify(hotspotAssignments));

        try {
            await api.post('/claims', formData);
            navigate('/customer/dashboard');
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to submit claim. Please try again.');
            setSubmitting(false);
        }
    };

    // Synthesize preview hotspots for the 3D canvas
    const previewHotspots = hotspotAssignments.map(item => ({
        zone: item.zone,
        label: item.label,
        severity: item.severity,
        photoUrl: 'preview_attached'
    }));

    if (loading) {
        return (
            <div className="text-center py-5">
                <div className="spinner-border text-primary" role="status"></div>
                <p className="mt-2 text-muted small">Loading claim submission form...</p>
            </div>
        );
    }

    return (
        <div className="mb-5">
            {/* Header Banner */}
            <div 
                className="portal-banner bg-dark text-white d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3"
                style={{ background: 'linear-gradient(135deg, #0b1120 0%, #0f172a 50%, #1e293b 100%)', color: '#ffffff' }}
            >
                <div>
                    <div className="d-flex align-items-center gap-2 mb-2">
                        <span className="badge bg-primary px-3 py-1 rounded-pill small fw-bold text-white shadow-sm">
                            Intelligent Claims
                        </span>
                        <span className="text-light small fw-medium">• 3D Visual Mapping</span>
                    </div>
                    <h2 className="fw-bold mb-1 text-white">File an Insurance Claim</h2>
                    <p className="text-light mb-0 small" style={{ color: '#cbd5e1' }}>
                        Submit incident documentation and pin your damage photographs onto an interactive 3D vehicle model.
                    </p>
                </div>
                <Link to="/customer/dashboard" className="btn btn-outline-light text-white px-3 py-2 fw-semibold rounded-3 shadow-sm">
                    &larr; Back to Dashboard
                </Link>
            </div>

            {/* Stepper Indicator */}
            <div className="card card-modern border-0 mb-4 p-3 bg-white">
                <div className="row text-center g-2">
                    <div className="col-4">
                        <div className="p-2 rounded bg-light border">
                            <span className="badge bg-primary rounded-circle me-1">1</span>
                            <strong className="small text-dark">Vehicle & Policy</strong>
                        </div>
                    </div>
                    <div className="col-4">
                        <div className="p-2 rounded bg-light border">
                            <span className="badge bg-primary rounded-circle me-1">2</span>
                            <strong className="small text-dark">Proofs & Photos</strong>
                        </div>
                    </div>
                    <div className="col-4">
                        <div className="p-2 rounded bg-light border">
                            <span className="badge bg-primary rounded-circle me-1">3</span>
                            <strong className="small text-dark">3D Damage Hotspots</strong>
                        </div>
                    </div>
                </div>
            </div>

            {vehicles.length === 0 ? (
                <div className="card card-modern border-0 p-5 text-center">
                    <span className="fs-1 d-block mb-3">🚗</span>
                    <h4 className="fw-bold text-dark">No Registered Vehicles Found</h4>
                    <p className="text-muted small mx-auto" style={{ maxWidth: '450px' }}>
                        Before filing an insurance claim, you need to have at least one registered vehicle in your account.
                    </p>
                    <div className="mt-3">
                        <Link to="/customer/vehicles" className="btn btn-primary px-4 py-2 fw-bold rounded-3 shadow-sm">
                            Register a Vehicle First &rarr;
                        </Link>
                    </div>
                </div>
            ) : (
                <div className="card card-modern border-0">
                    <div className="card-body p-4 p-md-5">
                        {error && (
                            <div className="alert alert-danger py-2 px-3 small rounded-3 d-flex align-items-center gap-2 mb-4">
                                <span>⚠️</span>
                                <div>{error}</div>
                            </div>
                        )}
                        
                        <form onSubmit={handleSubmit}>
                            {/* Section 1: Incident & Vehicle Details */}
                            <div className="mb-4">
                                <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom">
                                    <span className="fs-4">🚘</span>
                                    <div>
                                        <h5 className="fw-bold mb-0">1. Incident & Automobile Details</h5>
                                        <small className="text-muted">Select your vehicle and describe when and how the incident occurred.</small>
                                    </div>
                                </div>
                                
                                <div className="row g-3 mb-3">
                                    <div className="col-md-6">
                                        <label className="form-label fw-semibold small text-muted">Select Vehicle</label>
                                        <select 
                                            className="form-select" 
                                            name="vehicle" 
                                            value={textData.vehicle} 
                                            onChange={handleTextChange} 
                                            required
                                        >
                                            <option value="">-- Choose an Insured Vehicle --</option>
                                            {vehicles.map(v => (
                                                <option key={v._id} value={v._id}>
                                                    [{v.type}] {v.registrationNumber} — {v.make} {v.model}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="col-md-6">
                                        <label className="form-label fw-semibold small text-muted">Select Applicable Policy</label>
                                        <select 
                                            className="form-select" 
                                            name="policy" 
                                            value={textData.policy} 
                                            onChange={handleTextChange} 
                                            required
                                        >
                                            <option value="">-- Choose an Active Policy --</option>
                                            {policies.map(p => (
                                                <option key={p._id} value={p._id}>
                                                    {p.policyName} ({p.type}) — Up to ₹{p.coverageAmount?.toLocaleString('en-IN')}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div className="row g-3 mb-3">
                                    <div className="col-md-4">
                                        <label className="form-label fw-semibold small text-muted">
                                            Insurance Purchase / Inception Date
                                        </label>
                                        <input 
                                            type="date" 
                                            className="form-control" 
                                            name="insurancePurchaseDate" 
                                            value={textData.insurancePurchaseDate} 
                                            onChange={handleTextChange} 
                                            required 
                                            max={new Date().toISOString().split("T")[0]} 
                                        />
                                        <small className="text-muted d-block mt-1" style={{ fontSize: '0.75rem' }}>
                                            Date issued on your policy bond
                                        </small>
                                    </div>
                                    <div className="col-md-4">
                                        <label className="form-label fw-semibold small text-muted">Date of Incident</label>
                                        <input 
                                            type="date" 
                                            className="form-control" 
                                            name="incidentDate" 
                                            value={textData.incidentDate} 
                                            onChange={handleTextChange} 
                                            required 
                                            max={new Date().toISOString().split("T")[0]} 
                                        />
                                        <small className="text-muted d-block mt-1" style={{ fontSize: '0.75rem' }}>
                                            When accident occurred
                                        </small>
                                    </div>
                                    <div className="col-md-4">
                                        <label className="form-label fw-semibold small text-muted">Estimated Claim Amount (₹)</label>
                                        <div className="input-group">
                                            <span className="input-group-text">₹</span>
                                            <input 
                                                type="number" 
                                                className="form-control" 
                                                name="claimAmount" 
                                                placeholder="e.g. 25000"
                                                value={textData.claimAmount} 
                                                onChange={handleTextChange} 
                                                required 
                                                min="1000" 
                                            />
                                        </div>
                                        <small className="text-muted d-block mt-1" style={{ fontSize: '0.75rem' }}>
                                            Requested compensation
                                        </small>
                                    </div>
                                </div>

                                <div className="mb-3">
                                    <label className="form-label fw-semibold small text-muted">Primary Reason for Claim</label>
                                    <select 
                                        className="form-select" 
                                        name="reason" 
                                        value={textData.reason} 
                                        onChange={handleTextChange} 
                                        required
                                    >
                                        <option value="Road Accidents">🚗💥 Road Accidents (Collisions, Overturning, Multi-Vehicle Crash)</option>
                                        <option value="Natural Disasters">🌊🌪️ Natural Disasters (Floods, Cyclones, Earthquakes, Hail)</option>
                                        <option value="Fire Accidents">🔥 Fire Accidents (Engine Fire, Short Circuit, External Blaze)</option>
                                        <option value="Vehicle Theft">🚨 Vehicle Theft (Total Vehicle Theft or Stolen Parts)</option>
                                        <option value="Vandalism or Malicious Damage">🔨 Vandalism or Malicious Damage (Scratches, Riot/Strike Harm)</option>
                                        <option value="Accidental External Damage">🌲 Accidental External Damage (Falling Tree, Debris, Pillar Impact)</option>
                                        <option value="Animal Collision / Impact">🦌 Animal Collision / Impact (Stray Cattle, Wild Animal Hit)</option>
                                        <option value="Third-Party Property Damage">🏢 Third-Party Property Damage (Damage to Public/Private Property)</option>
                                        <option value="Other / Unforeseen Incident">❓ Other / Unforeseen Incident</option>
                                    </select>
                                    <small className="text-muted">Selecting the specific cause enables expedited damage assessment and automated surveyor dispatch.</small>
                                </div>

                                <div>
                                    <label className="form-label fw-semibold small text-muted">Incident Description & Narrative</label>
                                    <textarea 
                                        className="form-control" 
                                        name="description" 
                                        rows="3" 
                                        value={textData.description} 
                                        onChange={handleTextChange} 
                                        required 
                                        placeholder="Explain the circumstances of the incident, impact locations, and road or environmental conditions..."
                                    ></textarea>
                                </div>
                            </div>

                            {/* Section 2: Document Proofs */}
                            <div className="mb-4">
                                <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom">
                                    <span className="fs-4">📑</span>
                                    <div>
                                        <h5 className="fw-bold mb-0">2. Required Document Proofs</h5>
                                        <small className="text-muted">Upload your official identity and registration papers (JPG, PNG, PDF up to 5MB).</small>
                                    </div>
                                </div>
                                
                                <div className="row g-3 mb-3">
                                    <div className="col-md-4">
                                        <div className="border rounded-3 p-3 bg-light h-100">
                                            <label className="form-label fw-semibold small text-dark d-flex align-items-center gap-1">
                                                <span>📄</span>
                                                <span>Registration Certificate (RC)</span>
                                            </label>
                                            <input 
                                                type="file" 
                                                className="form-control" 
                                                accept=".jpg,.jpeg,.png,.pdf" 
                                                onChange={(e) => setRcUpload(e.target.files[0])} 
                                                required 
                                            />
                                            <small className="text-muted d-block mt-1">Official vehicle registration paper.</small>
                                        </div>
                                    </div>

                                    <div className="col-md-4">
                                        <div className="border rounded-3 p-3 bg-light h-100">
                                            <label className="form-label fw-semibold small text-dark d-flex align-items-center gap-1">
                                                <span>🪪</span>
                                                <span>Driving License</span>
                                            </label>
                                            <input 
                                                type="file" 
                                                className="form-control" 
                                                accept=".jpg,.jpeg,.png,.pdf" 
                                                onChange={(e) => setLicenseUpload(e.target.files[0])} 
                                                required 
                                            />
                                            <small className="text-muted d-block mt-1">Valid driving license of driver.</small>
                                        </div>
                                    </div>

                                    <div className="col-md-4">
                                        <div className="border border-primary border-opacity-50 rounded-3 p-3 bg-primary bg-opacity-10 h-100">
                                            <label className="form-label fw-bold small text-primary d-flex align-items-center gap-1">
                                                <span>🛡️</span>
                                                <span>Insurance Purchase Document</span>
                                            </label>
                                            <input 
                                                type="file" 
                                                className="form-control" 
                                                accept=".jpg,.jpeg,.png,.pdf" 
                                                onChange={(e) => setInsurancePolicyUpload(e.target.files[0])} 
                                                required 
                                            />
                                            <small className="text-muted d-block mt-1">
                                                Policy Bond, Cover Note, or Invoice (Subject to Admin verification).
                                            </small>
                                        </div>
                                    </div>
                                </div>

                                <div className="border rounded-3 p-3 bg-light">
                                    <label className="form-label fw-bold text-dark d-flex align-items-center gap-1 mb-1">
                                        <span>📸</span>
                                        <span>Damage Photographs (Upload 1 to 5 images)</span>
                                    </label>
                                    <p className="text-muted small mb-2">
                                        Upload crisp photos showing the vehicle damage. In the next section, you will pin each photo directly to a 3D zone on your vehicle.
                                    </p>
                                    <input 
                                        type="file" 
                                        className="form-control" 
                                        accept=".jpg,.jpeg,.png" 
                                        multiple 
                                        onChange={handleDamagePhotosChange} 
                                        required 
                                    />
                                    <small className="text-muted d-block mt-1">Hold CTRL or CMD to select multiple photos.</small>
                                </div>
                            </div>

                            {/* Section 3: Interactive 3D Damage Mapping */}
                            {damagePhotos.length > 0 && (
                                <div className="mb-4">
                                    <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom">
                                        <div className="d-flex align-items-center gap-2">
                                            <span className="fs-4">🌐</span>
                                            <div>
                                                <h5 className="fw-bold mb-0">3. Interactive 3D Vehicle Damage Mapping</h5>
                                                <small className="text-muted">Link each uploaded photograph to a real 3D vehicle zone for surveyor review.</small>
                                            </div>
                                        </div>
                                        <span className="badge bg-primary px-3 py-2 rounded-pill">
                                            {vehicleType} 3D Inspection
                                        </span>
                                    </div>

                                    {/* 3D Canvas Viewport */}
                                    <div className="mb-3">
                                        <ErrorBoundary title="3D Vehicle Viewport Paused">
                                            <VehicleInspectionCanvas 
                                                vehicleType={vehicleType}
                                                damageHotspots={previewHotspots}
                                                selectedZone={selected3DZone}
                                                allowMapping={true}
                                                onSelectHotspot={(zone) => setSelected3DZone(zone)}
                                            />
                                        </ErrorBoundary>
                                    </div>

                                    {/* Photo to Hotspot Mapping Controls */}
                                    <div className="card border rounded-3 overflow-hidden shadow-sm">
                                        <div className="card-header bg-light py-2 px-3 border-bottom">
                                            <span className="small fw-bold text-dark">Damage Photo Assignment Table</span>
                                        </div>
                                        <div className="table-responsive">
                                            <table className="table table-sm align-middle mb-0">
                                                <thead className="table-light text-muted small text-uppercase">
                                                    <tr>
                                                        <th className="ps-3 py-2">Photo File</th>
                                                        <th className="py-2">Mapped 3D Component</th>
                                                        <th className="py-2 pe-3">Damage Severity</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {hotspotAssignments.map((item, idx) => (
                                                        <tr key={idx} className={selected3DZone === item.zone ? 'table-primary' : ''}>
                                                            <td className="ps-3 py-2">
                                                                <strong className="small text-dark">{item.fileName}</strong>
                                                            </td>
                                                            <td className="py-2">
                                                                <select 
                                                                    className="form-select form-select-sm"
                                                                    value={item.zone}
                                                                    onChange={(e) => handleZoneChange(idx, e.target.value)}
                                                                >
                                                                    {activeZoneOptions.map((z) => (
                                                                        <option key={z.key} value={z.key}>{z.label}</option>
                                                                    ))}
                                                                </select>
                                                            </td>
                                                            <td className="py-2 pe-3">
                                                                <select 
                                                                    className="form-select form-select-sm"
                                                                    value={item.severity}
                                                                    onChange={(e) => handleSeverityChange(idx, e.target.value)}
                                                                >
                                                                    <option value="Minor">🟢 Minor Scratch / Dent</option>
                                                                    <option value="Moderate">🟡 Moderate Damage</option>
                                                                    <option value="Severe">🔴 Severe Structural Impact</option>
                                                                </select>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Submit Button */}
                            <div className="pt-3 border-top">
                                <button 
                                    type="submit" 
                                    className="btn btn-success btn-lg w-100 py-3 fw-bold rounded-3 shadow-sm d-flex align-items-center justify-content-center gap-2" 
                                    disabled={submitting}
                                >
                                    {submitting ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm" role="status"></span>
                                            <span>Submitting Claim & Encrypting Evidence...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span>Submit Insurance Claim</span>
                                            <span>&rarr;</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default NewClaim;
