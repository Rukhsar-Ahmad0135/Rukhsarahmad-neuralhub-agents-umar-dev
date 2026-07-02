// frontend/app/dashboard/(agents)/ddx-agent/_ReuseableComponents/NewPatientModal.tsx
'use client';

import React, { useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:5003';

interface Props {
    open: boolean;
    onClose: () => void;
    doctorId: string;
    onPatientCreated: () => void;
}

interface FormData {
    name: string; dateOfBirth: string; age: string; sex: string;
    height: string; weight: string; bloodGroup: string; preferredLanguage: string;
    contactPhone: string; contactEmail: string; mrnPlaceholder: string;
    occupation: string;
    existingDiseases: { name: string; duration: string; controlStatus: string }[];
    medications: { name: string; type: string; dose: string; frequency: string; startDate: string; route: string; duration: string }[];
    allergies: { allergen: string; type: string; reaction: string }[];
    surgeries: { type: string; year: string; notes: string }[];
    familyHistory: { heartDisease: boolean; hypertension: boolean; diabetes: boolean; cancer: boolean; stroke: boolean; geneticDisorders: boolean; notes: string };
    lifestyle: { smoking: string; alcohol: string; diet: string; physicalActivity: string; sleepPattern: string; stressLevel: string };
    reproductiveHealth: {
        pregnancyStatus: string; menstrualHistory: string; menopauseStatus: string;
        contraceptiveUse: string; contraceptiveDuration: string;
        sexuallyActive: string; sexualOrientation: string; partnerCount: string;
        barrierProtection: string; stiHistory: string;
    };
    vaccinations: { covid: boolean; flu: boolean; tetanus: boolean; hepatitis: boolean; notes: string };
    baseline: { bloodPressure: string; bloodSugar: string; cholesterol: string; heartRate: string };
    bloodTransfusion: {
        hasTransfusions: string;
        transfusions: { date: string; productType: string; indication: string; reaction: string; reactionDetails: string }[];
    };
    consent: { dataSharing: boolean; emergencyContact: string; communicationPreference: string; privacyLevel: string };
}

const defaultForm: FormData = {
    name: '', dateOfBirth: '', age: '', sex: 'Male',
    height: '', weight: '', bloodGroup: '', preferredLanguage: 'English',
    contactPhone: '', contactEmail: '', mrnPlaceholder: '',
    occupation: '',
    existingDiseases: [],
    medications: [],
    allergies: [],
    surgeries: [],
    familyHistory: { heartDisease: false, hypertension: false, diabetes: false, cancer: false, stroke: false, geneticDisorders: false, notes: '' },
    lifestyle: { smoking: 'Never', alcohol: 'Never', diet: '', physicalActivity: 'Sedentary', sleepPattern: '', stressLevel: 'Low' },
    reproductiveHealth: {
        pregnancyStatus: 'N/A', menstrualHistory: '', menopauseStatus: 'N/A',
        contraceptiveUse: '', contraceptiveDuration: '',
        sexuallyActive: 'No', sexualOrientation: '', partnerCount: '',
        barrierProtection: 'N/A', stiHistory: ''
    },
    vaccinations: { covid: false, flu: false, tetanus: false, hepatitis: false, notes: '' },
    baseline: { bloodPressure: '', bloodSugar: '', cholesterol: '', heartRate: '' },
    bloodTransfusion: {
        hasTransfusions: 'No',
        transfusions: []
    },
    consent: { dataSharing: true, emergencyContact: '', communicationPreference: 'Email', privacyLevel: 'Standard' },
};

const STEPS = [
    { number: 1, label: 'Patient Info', icon: '👤', description: 'Demographics & contact' },
    { number: 2, label: 'Medical History', icon: '📋', description: 'Existing conditions' },
    { number: 3, label: 'Medications', icon: '💊', description: 'Current medications' },
    { number: 4, label: 'Allergies', icon: '⚠️', description: 'Allergy profile' },
    { number: 5, label: 'Surgical History', icon: '🏥', description: 'Past surgeries' },
    { number: 6, label: 'Family History', icon: '🧬', description: 'Genetic risk factors' },
    { number: 7, label: 'Lifestyle', icon: '🏃', description: 'Risk behaviours' },
    { number: 8, label: 'Repro. Health', icon: '🌸', description: 'Reproductive status' },
    { number: 9, label: 'Vaccinations', icon: '💉', description: 'Immunisation record' },
    { number: 10, label: 'Baseline', icon: '📊', description: 'Baseline measurements' },
    { number: 11, label: 'Blood Transfusion', icon: '🩸', description: 'Transfusion history' },
    { number: 12, label: 'Consent', icon: '✅', description: 'Preferences & consent' },
];

// ── Style helpers ──
const inputStyle: React.CSSProperties = {
    width: '100%', padding: '9px 12px',
    background: '#1e293b', border: '1px solid #334155',
    borderRadius: '7px', color: '#e2e8f0', fontSize: '13px',
    outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit'
};

const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: '11px', fontWeight: '600',
    color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '5px'
};

const selectStyle: React.CSSProperties = {
    ...inputStyle, cursor: 'pointer', appearance: 'none',
    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%2364748b' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`,
    backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center', paddingRight: '28px'
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div>
        <label style={labelStyle}>{label}</label>
        {children}
    </div>
);

const Sel = ({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: string[] }) => (
    <select value={value} onChange={(e) => onChange(e.target.value)} style={selectStyle}>
        {options.map(o => <option key={o} value={o}>{o || '— Select —'}</option>)}
    </select>
);

const Check = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => (
    <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', padding: '8px 0', borderBottom: '1px solid #1e293b' }}>
        <div
            onClick={() => onChange(!checked)}
            style={{
                width: '18px', height: '18px', borderRadius: '5px', flexShrink: 0,
                background: checked ? '#3b82f6' : '#1e293b',
                border: checked ? '1px solid #3b82f6' : '1px solid #475569',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '11px', color: 'white', cursor: 'pointer', transition: 'all 0.15s'
            }}
        >{checked ? '✓' : ''}</div>
        <span style={{ fontSize: '13px', color: '#cbd5e1' }}>{label}</span>
    </label>
);

// ── Main Component ──
export default function NewPatientModal({ open, onClose, doctorId, onPatientCreated }: Props) {
    const [step, setStep] = useState(1);
    const [form, setForm] = useState<FormData>(defaultForm);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    if (!open) return null;

    const update = (field: keyof FormData, value: any) =>
        setForm(prev => ({ ...prev, [field]: value }));

    const updateNested = (parent: keyof FormData, field: string, value: any) =>
        setForm(prev => ({ ...prev, [parent]: { ...(prev[parent] as any), [field]: value } }));

    const handleClose = () => {
        setForm(defaultForm); setStep(1); setError(''); onClose();
    };

    const handleSubmit = async () => {
        setLoading(true); setError('');
        try {
            const patientRes = await fetch(`${API}/api/agents/ddx-agent/patients`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    doctor_id: doctorId,
                    patient_data: { name: form.name, age: parseInt(form.age), sex: form.sex, mrn_placeholder: form.mrnPlaceholder || null },
                }),
            });
            const patientPayload = await patientRes.json();
            if (patientPayload.status !== 'success') throw new Error('Failed to create patient.');
            const patientId = patientPayload.data.id;

            const records = [
                { field_type: 'demographics', content: { dateOfBirth: form.dateOfBirth, height: form.height, weight: form.weight, bloodGroup: form.bloodGroup, preferredLanguage: form.preferredLanguage, contactPhone: form.contactPhone, contactEmail: form.contactEmail, occupation: form.occupation } },
                { field_type: 'history', content: { existingDiseases: form.existingDiseases } },
                { field_type: 'medications', content: { medications: form.medications } },
                { field_type: 'allergies', content: { allergies: form.allergies } },
                { field_type: 'surgical_history', content: { surgeries: form.surgeries } },
                { field_type: 'family_history', content: form.familyHistory },
                { field_type: 'lifestyle', content: form.lifestyle },
                { field_type: 'reproductive_health', content: form.reproductiveHealth },
                { field_type: 'vaccinations', content: form.vaccinations },
                { field_type: 'baseline_measurements', content: form.baseline },
                { field_type: 'blood_transfusion', content: form.bloodTransfusion },
                { field_type: 'consent_preferences', content: form.consent },
            ];

            await Promise.all(records.map(record =>
                fetch(`${API}/api/agents/ddx-agent/patient/${patientId}/records`, {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ doctor_id: doctorId, ...record }),
                })
            ));

            onPatientCreated(); handleClose();
        } catch (err: any) {
            setError(err.message || 'Something went wrong.');
        } finally {
            setLoading(false);
        }
    };

    const currentStep = STEPS[step - 1];
    const progress = ((step - 1) / (STEPS.length - 1)) * 100;

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px'
        }}>
            <div style={{
                width: '100%', maxWidth: '720px', maxHeight: '90vh',
                background: '#0f172a', borderRadius: '16px',
                border: '1px solid #1e293b', display: 'flex',
                flexDirection: 'column', overflow: 'hidden',
                boxShadow: '0 25px 60px rgba(0,0,0,0.5)'
            }}>

                {/* Modal Header */}
                <div style={{ padding: '20px 24px 16px', borderBottom: '1px solid #1e293b' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{
                                width: '36px', height: '36px', borderRadius: '10px',
                                background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px'
                            }}>🩺</div>
                            <div>
                                <h2 style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: '#f1f5f9' }}>
                                    New Patient Record
                                </h2>
                                <p style={{ margin: 0, fontSize: '12px', color: '#475569' }}>
                                    {currentStep.icon} {currentStep.description}
                                </p>
                            </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{
                                padding: '3px 10px', borderRadius: '999px', fontSize: '12px',
                                background: '#1e3a5f', color: '#60a5fa', border: '1px solid #3b82f630'
                            }}>Step {step} / {STEPS.length}</span>
                            <button onClick={handleClose} style={{
                                width: '28px', height: '28px', borderRadius: '7px',
                                background: '#1e293b', border: '1px solid #334155',
                                color: '#94a3b8', cursor: 'pointer', fontSize: '14px',
                                display: 'flex', alignItems: 'center', justifyContent: 'center'
                            }}>✕</button>
                        </div>
                    </div>

                    {/* Progress Bar */}
                    <div style={{ height: '3px', background: '#1e293b', borderRadius: '999px', marginBottom: '14px' }}>
                        <div style={{
                            height: '100%', borderRadius: '999px',
                            background: 'linear-gradient(90deg, #3b82f6, #6366f1)',
                            width: `${progress}%`, transition: 'width 0.3s ease'
                        }} />
                    </div>

                    {/* Step Pills */}
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                        {STEPS.map((s) => (
                            <button
                                key={s.number}
                                onClick={() => setStep(s.number)}
                                style={{
                                    padding: '4px 10px', borderRadius: '999px', fontSize: '11px',
                                    fontWeight: '500', cursor: 'pointer', border: 'none',
                                    transition: 'all 0.15s',
                                    background: step === s.number ? '#1e3a5f' : step > s.number ? '#0f2a1a' : '#1e293b',
                                    color: step === s.number ? '#60a5fa' : step > s.number ? '#34d399' : '#475569',
                                    outline: step === s.number ? '1px solid #3b82f640' : 'none'
                                }}
                            >
                                {s.icon} {s.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Step Content */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
                    {error && (
                        <div style={{ padding: '10px 14px', borderRadius: '8px', background: '#450a0a', border: '1px solid #ef444430', color: '#fca5a5', fontSize: '13px', marginBottom: '16px' }}>
                            ⚠️ {error}
                        </div>
                    )}

                    {/* Step 1 */}
                    {step === 1 && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                            <div style={{ gridColumn: '1 / -1' }}>
                                <Field label="Full Name *">
                                    <input style={inputStyle} placeholder="e.g. John Smith" value={form.name} onChange={(e) => update('name', e.target.value)} />
                                </Field>
                            </div>
                            <Field label="Date of Birth">
                                <input style={inputStyle} type="date" value={form.dateOfBirth} onChange={(e) => update('dateOfBirth', e.target.value)} />
                            </Field>
                            <Field label="Age *">
                                <input style={inputStyle} type="number" placeholder="45" value={form.age} onChange={(e) => update('age', e.target.value)} />
                            </Field>
                            <Field label="Sex *">
                                <Sel value={form.sex} onChange={(v) => update('sex', v)} options={['Male', 'Female', 'Other']} />
                            </Field>
                            <Field label="Blood Group">
                                <Sel value={form.bloodGroup} onChange={(v) => update('bloodGroup', v)} options={['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown']} />
                            </Field>
                            <Field label="Occupation">
                                <input style={inputStyle} placeholder="e.g. Engineer, Teacher" value={form.occupation} onChange={(e) => update('occupation', e.target.value)} />
                            </Field>
                            <Field label="Height (cm)">
                                <input style={inputStyle} type="number" placeholder="175" value={form.height} onChange={(e) => update('height', e.target.value)} />
                            </Field>
                            <Field label="Weight (kg)">
                                <input style={inputStyle} type="number" placeholder="72" value={form.weight} onChange={(e) => update('weight', e.target.value)} />
                            </Field>
                            <Field label="Preferred Language">
                                <Sel value={form.preferredLanguage} onChange={(v) => update('preferredLanguage', v)} options={['English', 'Urdu', 'Arabic', 'Spanish', 'French', 'Other']} />
                            </Field>
                            <Field label="MRN (Optional)">
                                <input style={inputStyle} placeholder="Medical Record Number" value={form.mrnPlaceholder} onChange={(e) => update('mrnPlaceholder', e.target.value)} />
                            </Field>
                            <Field label="Phone">
                                <input style={inputStyle} placeholder="+1 234 567 8900" value={form.contactPhone} onChange={(e) => update('contactPhone', e.target.value)} />
                            </Field>
                            <div style={{ gridColumn: '1 / -1' }}>
                                <Field label="Email">
                                    <input style={inputStyle} type="email" placeholder="patient@email.com" value={form.contactEmail} onChange={(e) => update('contactEmail', e.target.value)} />
                                </Field>
                            </div>
                        </div>
                    )}

                    {/* Step 2 */}
                    {step === 2 && (
                        <div>
                            <p style={{ fontSize: '13px', color: '#64748b', marginTop: 0, marginBottom: '16px' }}>Existing conditions, their duration, and control status.</p>
                            {form.existingDiseases.map((d, i) => (
                                <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 150px 36px', gap: '8px', marginBottom: '8px', alignItems: 'end' }}>
                                    <div><label style={labelStyle}>Condition</label><input style={inputStyle} placeholder="e.g. Type 2 Diabetes" value={d.name} onChange={(e) => { const u = [...form.existingDiseases]; u[i].name = e.target.value; update('existingDiseases', u); }} /></div>
                                    <div><label style={labelStyle}>Duration</label><input style={inputStyle} placeholder="e.g. 5 years" value={d.duration} onChange={(e) => { const u = [...form.existingDiseases]; u[i].duration = e.target.value; update('existingDiseases', u); }} /></div>
                                    <div><label style={labelStyle}>Control Status</label><Sel value={d.controlStatus} onChange={(v) => { const u = [...form.existingDiseases]; u[i].controlStatus = v; update('existingDiseases', u); }} options={['Controlled', 'Partially Controlled', 'Poorly Controlled']} /></div>
                                    <button onClick={() => update('existingDiseases', form.existingDiseases.filter((_, idx) => idx !== i))} style={{ height: '36px', borderRadius: '7px', background: '#450a0a', border: '1px solid #ef444430', color: '#fca5a5', cursor: 'pointer', fontSize: '14px' }}>✕</button>
                                </div>
                            ))}
                            <button onClick={() => update('existingDiseases', [...form.existingDiseases, { name: '', duration: '', controlStatus: 'Controlled' }])} style={{ padding: '8px 14px', borderRadius: '7px', background: '#1e293b', border: '1px solid #334155', color: '#94a3b8', fontSize: '13px', cursor: 'pointer', marginTop: '4px' }}>+ Add Condition</button>
                        </div>
                    )}

                    {/* Step 3 */}
                    {step === 3 && (
                        <div>
                            <p style={{ fontSize: '13px', color: '#64748b', marginTop: 0, marginBottom: '16px' }}>All current medications including OTC and supplements.</p>
                            {form.medications.map((m, i) => (
                                <div key={i} style={{ padding: '14px', borderRadius: '10px', border: '1px solid #1e293b', marginBottom: '10px', background: '#0a0f1e' }}>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                        <div><label style={labelStyle}>Name</label><input style={inputStyle} placeholder="Medication name" value={m.name} onChange={(e) => { const u = [...form.medications]; u[i].name = e.target.value; update('medications', u); }} /></div>
                                        <div><label style={labelStyle}>Type</label><Sel value={m.type} onChange={(v) => { const u = [...form.medications]; u[i].type = v; update('medications', u); }} options={['Prescription', 'OTC', 'Supplement', 'Herbal']} /></div>
                                        <div><label style={labelStyle}>Dose</label><input style={inputStyle} placeholder="e.g. 500mg" value={m.dose} onChange={(e) => { const u = [...form.medications]; u[i].dose = e.target.value; update('medications', u); }} /></div>
                                        <div><label style={labelStyle}>Frequency</label><input style={inputStyle} placeholder="e.g. Twice daily" value={m.frequency} onChange={(e) => { const u = [...form.medications]; u[i].frequency = e.target.value; update('medications', u); }} /></div>
                                        <div><label style={labelStyle}>Route</label><Sel value={m.route} onChange={(v) => { const u = [...form.medications]; u[i].route = v; update('medications', u); }} options={['Oral', 'IV', 'Inhaled', 'Topical', 'Subcutaneous', 'IM', 'Other']} /></div>
                                        <div><label style={labelStyle}>Duration</label><input style={inputStyle} placeholder="e.g. 3 months, continuous" value={m.duration} onChange={(e) => { const u = [...form.medications]; u[i].duration = e.target.value; update('medications', u); }} /></div>
                                        <div><label style={labelStyle}>Start Date</label><input style={inputStyle} type="date" value={m.startDate} onChange={(e) => { const u = [...form.medications]; u[i].startDate = e.target.value; update('medications', u); }} /></div>
                                        <div style={{ display: 'flex', alignItems: 'flex-end' }}><button onClick={() => update('medications', form.medications.filter((_, idx) => idx !== i))} style={{ width: '100%', padding: '9px', borderRadius: '7px', background: '#450a0a', border: '1px solid #ef444430', color: '#fca5a5', cursor: 'pointer', fontSize: '13px' }}>Remove</button></div>
                                    </div>
                                </div>
                            ))}
                            <button onClick={() => update('medications', [...form.medications, { name: '', type: 'Prescription', dose: '', frequency: '', startDate: '', route: 'Oral', duration: '' }])} style={{ padding: '8px 14px', borderRadius: '7px', background: '#1e293b', border: '1px solid #334155', color: '#94a3b8', fontSize: '13px', cursor: 'pointer' }}>+ Add Medication</button>
                        </div>
                    )}

                    {/* Step 4 */}
                    {step === 4 && (
                        <div>
                            <p style={{ fontSize: '13px', color: '#64748b', marginTop: 0, marginBottom: '16px' }}>Drug, food, and environmental allergies.</p>
                            {form.allergies.map((a, i) => (
                                <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 120px 1fr 36px', gap: '8px', marginBottom: '8px', alignItems: 'end' }}>
                                    <div><label style={labelStyle}>Allergen</label><input style={inputStyle} placeholder="e.g. Penicillin" value={a.allergen} onChange={(e) => { const u = [...form.allergies]; u[i].allergen = e.target.value; update('allergies', u); }} /></div>
                                    <div><label style={labelStyle}>Type</label><Sel value={a.type} onChange={(v) => { const u = [...form.allergies]; u[i].type = v; update('allergies', u); }} options={['Drug', 'Food', 'Environmental', 'Other']} /></div>
                                    <div><label style={labelStyle}>Reaction</label><input style={inputStyle} placeholder="e.g. Anaphylaxis" value={a.reaction} onChange={(e) => { const u = [...form.allergies]; u[i].reaction = e.target.value; update('allergies', u); }} /></div>
                                    <button onClick={() => update('allergies', form.allergies.filter((_, idx) => idx !== i))} style={{ height: '36px', borderRadius: '7px', background: '#450a0a', border: '1px solid #ef444430', color: '#fca5a5', cursor: 'pointer', fontSize: '14px' }}>✕</button>
                                </div>
                            ))}
                            <button onClick={() => update('allergies', [...form.allergies, { allergen: '', type: 'Drug', reaction: '' }])} style={{ padding: '8px 14px', borderRadius: '7px', background: '#1e293b', border: '1px solid #334155', color: '#94a3b8', fontSize: '13px', cursor: 'pointer', marginTop: '4px' }}>+ Add Allergy</button>
                        </div>
                    )}

                    {/* Step 5 */}
                    {step === 5 && (
                        <div>
                            <p style={{ fontSize: '13px', color: '#64748b', marginTop: 0, marginBottom: '16px' }}>Past surgeries, major procedures, stents, implants.</p>
                            {form.surgeries.map((s, i) => (
                                <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 100px 2fr 36px', gap: '8px', marginBottom: '8px', alignItems: 'end' }}>
                                    <div><label style={labelStyle}>Procedure</label><input style={inputStyle} placeholder="e.g. Appendectomy" value={s.type} onChange={(e) => { const u = [...form.surgeries]; u[i].type = e.target.value; update('surgeries', u); }} /></div>
                                    <div><label style={labelStyle}>Year</label><input style={inputStyle} type="number" placeholder="2019" value={s.year} onChange={(e) => { const u = [...form.surgeries]; u[i].year = e.target.value; update('surgeries', u); }} /></div>
                                    <div><label style={labelStyle}>Notes / Complications</label><input style={inputStyle} placeholder="e.g. None, post-op infection" value={s.notes} onChange={(e) => { const u = [...form.surgeries]; u[i].notes = e.target.value; update('surgeries', u); }} /></div>
                                    <button onClick={() => update('surgeries', form.surgeries.filter((_, idx) => idx !== i))} style={{ height: '36px', borderRadius: '7px', background: '#450a0a', border: '1px solid #ef444430', color: '#fca5a5', cursor: 'pointer', fontSize: '14px' }}>✕</button>
                                </div>
                            ))}
                            <button onClick={() => update('surgeries', [...form.surgeries, { type: '', year: '', notes: '' }])} style={{ padding: '8px 14px', borderRadius: '7px', background: '#1e293b', border: '1px solid #334155', color: '#94a3b8', fontSize: '13px', cursor: 'pointer', marginTop: '4px' }}>+ Add Surgery</button>
                        </div>
                    )}

                    {/* Step 6 */}
                    {step === 6 && (
                        <div>
                            <p style={{ fontSize: '13px', color: '#64748b', marginTop: 0, marginBottom: '12px' }}>Conditions in close relatives (parents, siblings, children).</p>
                            <div style={{ marginBottom: '16px' }}>
                                {([['heartDisease', 'Heart Disease'], ['hypertension', 'Hypertension'], ['diabetes', 'Diabetes'], ['cancer', 'Cancer (any type)'], ['stroke', 'Stroke'], ['geneticDisorders', 'Genetic Disorders']] as [keyof typeof form.familyHistory, string][]).map(([key, label]) => (
                                    <Check key={key} label={label} checked={form.familyHistory[key] as boolean} onChange={(v) => updateNested('familyHistory', key, v)} />
                                ))}
                            </div>
                            <Field label="Additional Notes">
                                <textarea style={{ ...inputStyle, minHeight: '80px', resize: 'vertical' }} placeholder="Any other relevant family medical history..." value={form.familyHistory.notes} onChange={(e) => updateNested('familyHistory', 'notes', e.target.value)} />
                            </Field>
                        </div>
                    )}

                    {/* Step 7 */}
                    {step === 7 && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                            <Field label="Smoking"><Sel value={form.lifestyle.smoking} onChange={(v) => updateNested('lifestyle', 'smoking', v)} options={['Never', 'Former', 'Current (Light)', 'Current (Heavy)']} /></Field>
                            <Field label="Alcohol Use"><Sel value={form.lifestyle.alcohol} onChange={(v) => updateNested('lifestyle', 'alcohol', v)} options={['Never', 'Occasional', 'Moderate', 'Heavy']} /></Field>
                            <Field label="Physical Activity"><Sel value={form.lifestyle.physicalActivity} onChange={(v) => updateNested('lifestyle', 'physicalActivity', v)} options={['Sedentary', 'Light', 'Moderate', 'Active', 'Very Active']} /></Field>
                            <Field label="Stress Level"><Sel value={form.lifestyle.stressLevel} onChange={(v) => updateNested('lifestyle', 'stressLevel', v)} options={['Low', 'Moderate', 'High', 'Very High']} /></Field>
                            <Field label="Diet Pattern"><input style={inputStyle} placeholder="e.g. High sugar, vegetarian..." value={form.lifestyle.diet} onChange={(e) => updateNested('lifestyle', 'diet', e.target.value)} /></Field>
                            <Field label="Sleep Pattern"><input style={inputStyle} placeholder="e.g. 6 hrs, disrupted..." value={form.lifestyle.sleepPattern} onChange={(e) => updateNested('lifestyle', 'sleepPattern', e.target.value)} /></Field>
                        </div>
                    )}

                    {/* Step 8 */}
                    {step === 8 && (
                        <div>
                            <p style={{ fontSize: '13px', color: '#64748b', marginTop: 0, marginBottom: '16px' }}>Reproductive status and sexual history details (sexual history is optional and conditional).</p>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                                <Field label="Pregnancy Status"><Sel value={form.reproductiveHealth.pregnancyStatus} onChange={(v) => updateNested('reproductiveHealth', 'pregnancyStatus', v)} options={['N/A', 'Not Pregnant', 'Pregnant', 'Postpartum', 'Unknown']} /></Field>
                                <Field label="Menopause Status"><Sel value={form.reproductiveHealth.menopauseStatus} onChange={(v) => updateNested('reproductiveHealth', 'menopauseStatus', v)} options={['N/A', 'Pre-menopausal', 'Peri-menopausal', 'Post-menopausal']} /></Field>
                                <Field label="Menstrual History"><input style={inputStyle} placeholder="e.g. Regular, 28-day cycle" value={form.reproductiveHealth.menstrualHistory} onChange={(e) => updateNested('reproductiveHealth', 'menstrualHistory', e.target.value)} /></Field>
                                <Field label="Contraceptive Use"><input style={inputStyle} placeholder="e.g. Oral contraceptive pill" value={form.reproductiveHealth.contraceptiveUse} onChange={(e) => updateNested('reproductiveHealth', 'contraceptiveUse', e.target.value)} /></Field>
                                <Field label="Contraceptive Duration"><input style={inputStyle} placeholder="e.g. 2 years" value={form.reproductiveHealth.contraceptiveDuration} onChange={(e) => updateNested('reproductiveHealth', 'contraceptiveDuration', e.target.value)} /></Field>
                                <Field label="Sexually Active"><Sel value={form.reproductiveHealth.sexuallyActive} onChange={(v) => updateNested('reproductiveHealth', 'sexuallyActive', v)} options={['No', 'Yes', 'Unknown']} /></Field>
                            </div>
                            
                            {form.reproductiveHealth.sexuallyActive === 'Yes' && (
                                <div style={{ borderTop: '1px solid #1e293b', marginTop: '16px', paddingTop: '16px' }}>
                                    <h4 style={{ margin: '0 0 12px', fontSize: '12px', color: '#818cf8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Sexual History (Conditional)</h4>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                                        <Field label="Sexual Orientation"><Sel value={form.reproductiveHealth.sexualOrientation} onChange={(v) => updateNested('reproductiveHealth', 'sexualOrientation', v)} options={['', 'Heterosexual', 'Homosexual', 'Bisexual', 'Other', 'Prefer not to say']} /></Field>
                                        <Field label="Number of Partners"><input style={inputStyle} placeholder="e.g. 1, 2+" value={form.reproductiveHealth.partnerCount} onChange={(e) => updateNested('reproductiveHealth', 'partnerCount', e.target.value)} /></Field>
                                        <Field label="Barrier Protection"><Sel value={form.reproductiveHealth.barrierProtection} onChange={(v) => updateNested('reproductiveHealth', 'barrierProtection', v)} options={['Always', 'Sometimes', 'Never', 'N/A']} /></Field>
                                        <Field label="History of STIs"><input style={inputStyle} placeholder="e.g. None, Chlamydia (2021)" value={form.reproductiveHealth.stiHistory} onChange={(e) => updateNested('reproductiveHealth', 'stiHistory', e.target.value)} /></Field>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Step 9 */}
                    {step === 9 && (
                        <div>
                            <p style={{ fontSize: '13px', color: '#64748b', marginTop: 0, marginBottom: '12px' }}>Mark all vaccines the patient has received.</p>
                            <div style={{ marginBottom: '16px' }}>
                                <Check label="COVID-19" checked={form.vaccinations.covid} onChange={(v) => updateNested('vaccinations', 'covid', v)} />
                                <Check label="Influenza (Flu)" checked={form.vaccinations.flu} onChange={(v) => updateNested('vaccinations', 'flu', v)} />
                                <Check label="Tetanus" checked={form.vaccinations.tetanus} onChange={(v) => updateNested('vaccinations', 'tetanus', v)} />
                                <Check label="Hepatitis" checked={form.vaccinations.hepatitis} onChange={(v) => updateNested('vaccinations', 'hepatitis', v)} />
                            </div>
                            <Field label="Notes / Missing Vaccines">
                                <textarea style={{ ...inputStyle, minHeight: '80px', resize: 'vertical' }} placeholder="Any missing or uncertain vaccines..." value={form.vaccinations.notes} onChange={(e) => updateNested('vaccinations', 'notes', e.target.value)} />
                            </Field>
                        </div>
                    )}

                    {/* Step 10 */}
                    {step === 10 && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                            <Field label="Blood Pressure (usual range)"><input style={inputStyle} placeholder="e.g. 120/80 mmHg" value={form.baseline.bloodPressure} onChange={(e) => updateNested('baseline', 'bloodPressure', e.target.value)} /></Field>
                            <Field label="Blood Sugar"><input style={inputStyle} placeholder="e.g. 5.4 mmol/L fasting" value={form.baseline.bloodSugar} onChange={(e) => updateNested('baseline', 'bloodSugar', e.target.value)} /></Field>
                            <Field label="Cholesterol"><input style={inputStyle} placeholder="e.g. Total 4.2 mmol/L" value={form.baseline.cholesterol} onChange={(e) => updateNested('baseline', 'cholesterol', e.target.value)} /></Field>
                            <Field label="Heart Rate (baseline)"><input style={inputStyle} placeholder="e.g. 72 bpm" value={form.baseline.heartRate} onChange={(e) => updateNested('baseline', 'heartRate', e.target.value)} /></Field>
                        </div>
                    )}

                    {/* Step 11 */}
                    {step === 11 && (
                        <div>
                            <p style={{ fontSize: '13px', color: '#64748b', marginTop: 0, marginBottom: '16px' }}>Record previous blood transfusions and any transfusion reactions.</p>
                            <div style={{ marginBottom: '16px' }}>
                                <Field label="Has history of blood transfusions?">
                                    <Sel value={form.bloodTransfusion.hasTransfusions} onChange={(v) => updateNested('bloodTransfusion', 'hasTransfusions', v)} options={['No', 'Yes', 'Unknown']} />
                                </Field>
                            </div>
                            
                            {form.bloodTransfusion.hasTransfusions === 'Yes' && (
                                <div style={{ borderTop: '1px solid #1e293b', marginTop: '16px', paddingTop: '16px' }}>
                                    <h4 style={{ margin: '0 0 12px', fontSize: '12px', color: '#818cf8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Transfusion Entries</h4>
                                    {form.bloodTransfusion.transfusions.map((t, idx) => (
                                        <div key={idx} style={{ padding: '14px', borderRadius: '10px', border: '1px solid #1e293b', marginBottom: '10px', background: '#0a0f1e' }}>
                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                                <Field label="Date of Transfusion">
                                                    <input style={inputStyle} type="date" value={t.date} onChange={(e) => {
                                                        const u = [...form.bloodTransfusion.transfusions]; u[idx].date = e.target.value; updateNested('bloodTransfusion', 'transfusions', u);
                                                    }} />
                                                </Field>
                                                <Field label="Product Type">
                                                    <Sel value={t.productType} onChange={(v) => {
                                                        const u = [...form.bloodTransfusion.transfusions]; u[idx].productType = v; updateNested('bloodTransfusion', 'transfusions', u);
                                                    }} options={['Packed Red Blood Cells (PRBC)', 'Fresh Frozen Plasma (FFP)', 'Platelets', 'Cryoprecipitate', 'Whole Blood', 'Other']} />
                                                </Field>
                                                <Field label="Indication">
                                                    <input style={inputStyle} placeholder="e.g. Acute blood loss, anemia" value={t.indication} onChange={(e) => {
                                                        const u = [...form.bloodTransfusion.transfusions]; u[idx].indication = e.target.value; updateNested('bloodTransfusion', 'transfusions', u);
                                                    }} />
                                                </Field>
                                                <Field label="Reaction Type">
                                                    <Sel value={t.reaction} onChange={(v) => {
                                                        const u = [...form.bloodTransfusion.transfusions]; u[idx].reaction = v; updateNested('bloodTransfusion', 'transfusions', u);
                                                    }} options={['None', 'Allergic (mild)', 'Febrile non-hemolytic', 'Acute hemolytic', 'TRALI', 'TACO', 'Other']} />
                                                </Field>
                                                <div style={{ gridColumn: '1 / -1' }}>
                                                    <Field label="Reaction Details / Symptoms">
                                                        <input style={inputStyle} placeholder="e.g. Hive breakout, fever of 101F, dyspnea" value={t.reactionDetails} onChange={(e) => {
                                                            const u = [...form.bloodTransfusion.transfusions]; u[idx].reactionDetails = e.target.value; updateNested('bloodTransfusion', 'transfusions', u);
                                                        }} />
                                                    </Field>
                                                </div>
                                                <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
                                                    <button onClick={() => {
                                                        const u = form.bloodTransfusion.transfusions.filter((_, i) => i !== idx); updateNested('bloodTransfusion', 'transfusions', u);
                                                    }} style={{ padding: '6px 14px', borderRadius: '7px', background: '#450a0a', border: '1px solid #ef444430', color: '#fca5a5', cursor: 'pointer', fontSize: '12px' }}>Remove Entry</button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    <button onClick={() => {
                                        const u = [...form.bloodTransfusion.transfusions, { date: '', productType: 'Packed Red Blood Cells (PRBC)', indication: '', reaction: 'None', reactionDetails: '' }];
                                        updateNested('bloodTransfusion', 'transfusions', u);
                                    }} style={{ padding: '8px 14px', borderRadius: '7px', background: '#1e293b', border: '1px solid #334155', color: '#94a3b8', fontSize: '13px', cursor: 'pointer' }}>+ Add Transfusion Entry</button>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Step 12 */}
                    {step === 12 && (
                        <div>
                            <p style={{ fontSize: '13px', color: '#64748b', marginTop: 0, marginBottom: '12px' }}>Patient consent and communication preferences.</p>
                            <Check label="Consent to data sharing between NeuralHub agents" checked={form.consent.dataSharing} onChange={(v) => updateNested('consent', 'dataSharing', v)} />
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginTop: '16px' }}>
                                <div style={{ gridColumn: '1 / -1' }}>
                                    <Field label="Emergency Contact">
                                        <input style={inputStyle} placeholder="Name + phone number" value={form.consent.emergencyContact} onChange={(e) => updateNested('consent', 'emergencyContact', e.target.value)} />
                                    </Field>
                                </div>
                                <Field label="Communication Preference"><Sel value={form.consent.communicationPreference} onChange={(v) => updateNested('consent', 'communicationPreference', v)} options={['Email', 'SMS', 'Phone Call', 'Portal']} /></Field>
                                <Field label="Privacy Level"><Sel value={form.consent.privacyLevel} onChange={(v) => updateNested('consent', 'privacyLevel', v)} options={['Standard', 'Strict', 'Research Allowed']} /></Field>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div style={{
                    padding: '16px 24px', borderTop: '1px solid #1e293b',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    background: '#0a0f1e'
                }}>
                    <button
                        onClick={() => setStep(s => s - 1)}
                        disabled={step === 1}
                        style={{
                            padding: '9px 18px', borderRadius: '7px',
                            background: 'transparent', border: '1px solid #334155',
                            color: step === 1 ? '#334155' : '#94a3b8',
                            fontSize: '13px', cursor: step === 1 ? 'not-allowed' : 'pointer',
                            fontWeight: '500'
                        }}
                    >← Back</button>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {step < STEPS.length ? (
                            <button
                                onClick={() => setStep(s => s + 1)}
                                disabled={step === 1 && (!form.name || !form.age)}
                                style={{
                                    padding: '9px 22px', borderRadius: '7px',
                                    background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                                    border: 'none', color: 'white', fontSize: '13px',
                                    fontWeight: '600', cursor: (step === 1 && (!form.name || !form.age)) ? 'not-allowed' : 'pointer',
                                    opacity: (step === 1 && (!form.name || !form.age)) ? 0.5 : 1
                                }}
                            >Continue →</button>
                        ) : (
                            <button
                                onClick={handleSubmit}
                                disabled={loading}
                                style={{
                                    padding: '9px 24px', borderRadius: '7px',
                                    background: loading ? '#1e3a5f' : 'linear-gradient(135deg, #3b82f6, #6366f1)',
                                    border: 'none', color: 'white', fontSize: '13px',
                                    fontWeight: '600', cursor: loading ? 'not-allowed' : 'pointer',
                                    display: 'flex', alignItems: 'center', gap: '8px', minWidth: '140px', justifyContent: 'center'
                                }}
                            >
                                {loading ? (
                                    <>
                                        <span style={{ width: '12px', height: '12px', border: '2px solid white', borderTopColor: 'transparent', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.6s linear infinite' }} />
                                        Saving...
                                    </>
                                ) : '✓ Create Patient'}
                            </button>
                        )}
                    </div>
                </div>
            </div>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );
}