// frontend/app/dashboard/(agents)/ddx-agent/_ReuseableComponents/PatientCard.tsx
'use client';

import React, { useState, useEffect } from 'react';
import type { Patient, ClinicalRecord, UploadedDocument } from '../page';

const API = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:5003';

interface Props {
    patient: Patient;
    onRefresh?: () => void;
    onDeleteSuccess?: () => void;
}

const CLINICAL_SECTIONS = [
    { key: 'demographics', icon: '👤', label: 'Patient Information', description: 'Contact info, blood group, preferred language', color: '#3b82f6' },
    { key: 'history', icon: '📋', label: 'Medical History', description: 'Existing diseases, durations, control status', color: '#6366f1' },
    { key: 'medications', icon: '💊', label: 'Current Medications', description: 'Prescriptions, OTC drugs, supplements', color: '#8b5cf6' },
    { key: 'allergies', icon: '⚠️', label: 'Allergies & Sensitivities', description: 'Drug, food, environmental allergies', color: '#ef4444' },
    { key: 'surgical_history', icon: '🏥', label: 'Surgical & Hospital History', description: 'Past surgeries and major procedures', color: '#f59e0b' },
    { key: 'family_history', icon: '🧬', label: 'Family Medical History', description: 'Heart disease, diabetes, cancer, genetics', color: '#10b981' },
    { key: 'lifestyle', icon: '🏃', label: 'Lifestyle & Risk Factors', description: 'Smoking, alcohol, diet, activity, sleep', color: '#0ea5e9' },
    { key: 'reproductive_health', icon: '🌸', label: 'Reproductive Health', description: 'Pregnancy, menstrual history, contraceptives', color: '#ec4899' },
    { key: 'vaccinations', icon: '💉', label: 'Vaccination History', description: 'COVID, flu, hepatitis, missing vaccines', color: '#14b8a6' },
    { key: 'baseline_measurements', icon: '📊', label: 'Baseline Measurements', description: 'BP, blood sugar, cholesterol, heart rate', color: '#f97316' },
    { key: 'chief_complaint', icon: '🩺', label: 'Chief Complaint & HPI', description: 'Primary complaint, duration, illness history', color: '#6366f1' },
    { key: 'examinations', icon: '🔬', label: 'Examinations', description: 'Vitals, systemic and general exam findings', color: '#3b82f6' },
    { key: 'blood_transfusion', icon: '🩸', label: 'Blood Transfusion History', description: 'Previous blood transfusions and reactions', color: '#ef4444' },
];

const getSectionDefaults = (key: string) => {
    switch (key) {
        case 'demographics':
            return { dateOfBirth: '', height: '', weight: '', bloodGroup: '', preferredLanguage: 'English', contactPhone: '', contactEmail: '', occupation: '' };
        case 'history':
            return { existingDiseases: [] };
        case 'medications':
            return { medications: [] };
        case 'allergies':
            return { allergies: [] };
        case 'surgical_history':
            return { surgeries: [] };
        case 'family_history':
            return { heartDisease: false, hypertension: false, diabetes: false, cancer: false, stroke: false, geneticDisorders: false, notes: '' };
        case 'lifestyle':
            return { smoking: 'Never', alcohol: 'Never', physicalActivity: 'Sedentary', stressLevel: 'Low', diet: '', sleepPattern: '' };
        case 'reproductive_health':
            return { pregnancyStatus: 'N/A', menopauseStatus: 'N/A', menstrualHistory: '', contraceptiveUse: '', contraceptiveDuration: '', sexuallyActive: 'No', sexualOrientation: '', partnerCount: '', barrierProtection: 'N/A', stiHistory: '' };
        case 'vaccinations':
            return { covid: false, flu: false, tetanus: false, hepatitis: false, notes: '' };
        case 'baseline_measurements':
            return { bloodPressure: '', bloodSugar: '', cholesterol: '', heartRate: '' };
        case 'chief_complaint':
            return { complaint: '', duration: '', onset: '' };
        case 'examinations':
            return { vitals: '', generalAppearance: '', systemicFindings: '' };
        case 'blood_transfusion':
            return { hasTransfusions: 'No', transfusions: [] };
        default:
            return {};
    }
};

const getRecordSummary = (key: string, content: any) => {
    if (!content) return '';
    try {
        switch (key) {
            case 'demographics':
                return [
                    content.bloodGroup ? `Blood: ${content.bloodGroup}` : '',
                    content.height ? `${content.height}cm` : '',
                    content.weight ? `${content.weight}kg` : '',
                    content.occupation ? `Job: ${content.occupation}` : '',
                ].filter(Boolean).join(', ');
            case 'history': {
                const list = content.existingDiseases || [];
                return list.length > 0 
                    ? list.map((d: any) => `${d.name} (${d.controlStatus || d.severity || 'Controlled'})`).join(', ')
                    : 'No conditions';
            }
            case 'medications': {
                const list = content.medications || [];
                return list.length > 0
                    ? list.map((m: any) => `${m.name} (${m.route || 'Oral'})`).join(', ')
                    : 'No medications';
            }
            case 'allergies': {
                const list = content.allergies || [];
                return list.length > 0
                    ? list.map((a: any) => a.allergen).join(', ')
                    : 'No allergies';
            }
            case 'surgical_history': {
                const list = content.surgeries || [];
                return list.length > 0
                    ? list.map((s: any) => s.type || s.name).join(', ')
                    : 'No surgeries';
            }
            case 'family_history': {
                const parts = [];
                if (content.heartDisease) parts.push('Heart');
                if (content.hypertension) parts.push('HTN');
                if (content.diabetes) parts.push('Diabetes');
                if (content.cancer) parts.push('Cancer');
                if (content.stroke) parts.push('Stroke');
                return parts.length > 0 ? parts.join(', ') : 'No genetic risks';
            }
            case 'lifestyle':
                return `Smoking: ${content.smoking || 'Never'}, Alcohol: ${content.alcohol || 'Never'}`;
            case 'reproductive_health':
                return [
                    content.pregnancyStatus && content.pregnancyStatus !== 'N/A' ? `Preg: ${content.pregnancyStatus}` : '',
                    content.contraceptiveUse ? `Contraceptive: ${content.contraceptiveUse}` : '',
                    content.sexuallyActive ? `Sexually Active: ${content.sexuallyActive}` : '',
                ].filter(Boolean).join(', ');
            case 'vaccinations': {
                const v = [];
                if (content.covid) v.push('COVID');
                if (content.flu) v.push('Flu');
                if (content.tetanus) v.push('Tetanus');
                return v.length > 0 ? `Vaccines: ${v.join(', ')}` : 'None';
            }
            case 'baseline_measurements':
                return [
                    content.bloodPressure ? `BP: ${content.bloodPressure}` : '',
                    content.bloodSugar ? `Sugar: ${content.bloodSugar}` : '',
                ].filter(Boolean).join(', ');
            case 'chief_complaint':
                return content.complaint ? `${content.complaint}` : '';
            case 'examinations':
                return content.vitals ? `Vitals: ${content.vitals}` : '';
            case 'blood_transfusion':
                return content.hasTransfusions === 'Yes'
                    ? `Transfusions: Yes (${content.transfusions?.length || 0} entries)`
                    : `Transfusions: ${content.hasTransfusions || 'No'}`;
            default:
                return '';
        }
    } catch {
        return '';
    }
};

// Simulated templates removed. Real file uploads are used.

export default function PatientCard({ patient, onRefresh, onDeleteSuccess }: Props) {
    const [deleting, setDeleting] = useState(false);

    // Edit Clinical Section States
    const [activeSection, setActiveSection] = useState<typeof CLINICAL_SECTIONS[0] | null>(null);
    const [formData, setFormData] = useState<any>({});
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState('');

    const handleDeletePatient = async () => {
        if (!window.confirm(`Are you sure you want to delete patient "${patient.name}"? This action is permanent and will delete all related records and timeline documents.`)) {
            return;
        }
        setDeleting(true);
        try {
            const res = await fetch(`${API}/api/agents/ddx-agent/patient/${patient.id}/${patient.doctorId}`, {
                method: 'DELETE'
            });
            const payload = await res.json();
            if (payload.status === 'success') {
                if (onDeleteSuccess) {
                    onDeleteSuccess();
                }
            } else {
                alert(payload.detail || 'Failed to delete patient.');
            }
        } catch (err: any) {
            console.error('Delete failed:', err);
            alert('An error occurred during deletion.');
        } finally {
            setDeleting(false);
        }
    };

    // Timeline States
    const [timeline, setTimeline] = useState<any[]>([]);
    const [loadingTimeline, setLoadingTimeline] = useState(false);

    // Document Ingestion States
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [reportDate, setReportDate] = useState(new Date().toISOString().substring(0, 16));
    const [showTextPreviewId, setShowTextPreviewId] = useState<string | null>(null);

    // Split saving states
    const [visitSavingProgress, setVisitSavingProgress] = useState(-1);
    const [visitSavingSuccess, setVisitSavingSuccess] = useState('');
    const [fileSavingProgress, setFileSavingProgress] = useState(-1);
    const [fileSavingSuccess, setFileSavingSuccess] = useState('');

    // Visit Encounter Form States
    const [visitType, setVisitType] = useState('Routine Checkup');
    const [visitComplaint, setVisitComplaint] = useState('');
    const [onset, setOnset] = useState('');
    const [duration, setDuration] = useState('');
    const [severity, setSeverity] = useState('Mild');
    const [associatedSymptoms, setAssociatedSymptoms] = useState('');
    const [modifyingFactors, setModifyingFactors] = useState('');
    const [bpSys, setBpSys] = useState('');
    const [bpDia, setBpDia] = useState('');
    const [heartRate, setHeartRate] = useState('');
    const [temperature, setTemperature] = useState('');
    const [respRate, setRespRate] = useState('');
    const [examNotes, setExamNotes] = useState('');
    const [visitDate, setVisitDate] = useState(new Date().toISOString().substring(0, 16));

    // Longitudinal Synthesis States
    const [synthesizing, setSynthesizing] = useState(false);
    const [synthesisReport, setSynthesisReport] = useState<any | null>(null);

    const createdDate = new Date(patient.createdAt).toLocaleDateString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric',
    });

    const pInitials = patient.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);

    // Fetch chronological timeline
    const fetchTimeline = async () => {
        setLoadingTimeline(true);
        try {
            const res = await fetch(`${API}/api/agents/ddx-agent/patient/${patient.id}/timeline`);
            const payload = await res.json();
            if (payload.status === 'success') {
                setTimeline(payload.data);
            }
        } catch (err) {
            console.error('Failed to fetch timeline:', err);
        } finally {
            setLoadingTimeline(false);
        }
    };

    useEffect(() => {
        fetchTimeline();
        setSynthesisReport(null); // Reset report when patient changes
    }, [patient.id]);

    // Initialize/Sync edit form data when modal opens
    useEffect(() => {
        if (activeSection) {
            const record = patient.clinicalRecords?.find(r => r.fieldType === activeSection.key);
            if (record) {
                setFormData(record.content || getSectionDefaults(activeSection.key));
            } else {
                setFormData(getSectionDefaults(activeSection.key));
            }
            setSaveError('');
        }
    }, [activeSection, patient.clinicalRecords]);

    const handleSave = async () => {
        if (!activeSection) return;
        setSaving(true);
        setSaveError('');
        try {
            const doctorId = patient.doctorId;
            if (!doctorId) throw new Error('Doctor reference missing.');

            // Add encounterDate matching current time for new updates
            const res = await fetch(`${API}/api/agents/ddx-agent/patient/${patient.id}/records`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    doctor_id: doctorId,
                    field_type: activeSection.key,
                    content: formData
                })
            });

            const payload = await res.json();
            if (payload.status !== 'success') {
                throw new Error(payload.detail || 'Failed to save section data.');
            }

            setActiveSection(null);
            if (onRefresh) onRefresh();
            fetchTimeline();
        } catch (err: any) {
            setSaveError(err.message || 'Error occurred while saving.');
        } finally {
            setSaving(false);
        }
    };

    const handleLabReportSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFileSavingProgress(0);
        setFileSavingSuccess('');

        if (!selectedFile) {
            alert('Please select or drag a local file first.');
            setFileSavingProgress(-1);
            return;
        }

        // Simple visual loading feedback
        const interval = setInterval(() => {
            setFileSavingProgress(p => {
                if (p >= 95) {
                    clearInterval(interval);
                    return 95;
                }
                return p + 15;
            });
        }, 80);

        try {
            const formDataPayload = new FormData();
            formDataPayload.append('file', selectedFile);
            formDataPayload.append('doctor_id', patient.doctorId);
            formDataPayload.append('report_date', new Date(reportDate).toISOString());

            const res = await fetch(`${API}/api/agents/ddx-agent/patient/${patient.id}/upload`, {
                method: 'POST',
                body: formDataPayload,
            });

            clearInterval(interval);
            setFileSavingProgress(100);

            const payload = await res.json();
            if (payload.status !== 'success') {
                throw new Error(payload.detail || 'Backend upload failed.');
            }

            setFileSavingSuccess(`Success: "${selectedFile.name}" uploaded, parsed, and indexed!`);
            setSelectedFile(null);
            fetchTimeline();
            if (onRefresh) onRefresh();
        } catch (err: any) {
            alert(err.message || 'File upload pipeline failed.');
        } finally {
            setTimeout(() => setFileSavingProgress(-1), 400);
        }
    };

    const handleVisitEncounterSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setVisitSavingProgress(0);
        setVisitSavingSuccess('');

        if (!visitComplaint.trim()) {
            alert('Please enter a chief complaint or reason for the visit.');
            setVisitSavingProgress(-1);
            return;
        }

        const interval = setInterval(() => {
            setVisitSavingProgress(p => {
                if (p >= 100) {
                    clearInterval(interval);
                    return 100;
                }
                return p + 25;
            });
        }, 100);

        try {
            const bp = bpSys && bpDia ? `${bpSys}/${bpDia} mmHg` : '';
            const hr = heartRate ? `${heartRate} bpm` : '';
            const temp = temperature ? `${temperature} °F` : '';
            const rr = respRate ? `${respRate} rpm` : '';

            const payloadContent = {
                visitType,
                complaint: visitComplaint,
                onset,
                duration,
                severity,
                associatedSymptoms,
                modifyingFactors,
                vitals: {
                    bloodPressure: bp,
                    heartRate: hr,
                    temperature: temp,
                    respiratoryRate: rr
                },
                notes: examNotes
            };

            const res = await fetch(`${API}/api/agents/ddx-agent/patient/${patient.id}/records`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    doctor_id: patient.doctorId,
                    field_type: 'encounter',
                    content: payloadContent,
                    encounter_date: new Date(visitDate).toISOString()
                })
            });

            const payload = await res.json();
            if (payload.status !== 'success') throw new Error(payload.detail || 'Failed to save visit notes.');

            clearInterval(interval);
            setVisitSavingProgress(100);
            setVisitSavingSuccess(`Success: Visit encounter record saved to patient clinical timeline!`);
            
            // Clear form inputs
            setVisitComplaint('');
            setOnset('');
            setDuration('');
            setSeverity('Mild');
            setAssociatedSymptoms('');
            setModifyingFactors('');
            setBpSys('');
            setBpDia('');
            setHeartRate('');
            setTemperature('');
            setRespRate('');
            setExamNotes('');
            fetchTimeline();
            if (onRefresh) onRefresh();
        } catch (err: any) {
            alert(err.message || 'Failed to save visit record.');
        } finally {
            setTimeout(() => setVisitSavingProgress(-1), 400);
        }
    };

    // Synthesis Engine compiling documents and encounters
    const handleLongitudinalSynthesis = async () => {
        setSynthesizing(true);
        setSynthesisReport(null);
        try {
            const res = await fetch(`${API}/api/agents/ddx-agent/patient/${patient.id}/diagnose`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ doctor_id: patient.doctorId })
            });
            const payload = await res.json();
            if (payload.status === 'success') {
                const data = payload.data;
                
                // Map backend structure to frontend structure
                const mappedReport = {
                    differential: (data.differential || []).map((d: any) => {
                        const supporting = d.supporting_evidence ? d.supporting_evidence.join('; ') : '';
                        const contradicting = d.contradicting_evidence && d.contradicting_evidence.length > 0
                            ? ` (Contradicting: ${d.contradicting_evidence.join('; ')})`
                            : '';
                        const evidenceText = `${supporting}${contradicting}` || 'No explicit evidence cited.';
                        return {
                            diagnosis: d.diagnosis + (d.icd10 && d.icd10 !== 'N/A' ? ` (${d.icd10})` : ''),
                            confidence: d.confidence,
                            evidence: evidenceText,
                            icd10: d.icd10
                        };
                    }),
                    rare_differential: (data.rare_differential || []).map((d: any) => {
                        const supporting = d.supporting_evidence ? d.supporting_evidence.join('; ') : '';
                        const contradicting = d.contradicting_evidence && d.contradicting_evidence.length > 0
                            ? ` (Contradicting: ${d.contradicting_evidence.join('; ')})`
                            : '';
                        const evidenceText = `${supporting}${contradicting}` || 'No explicit evidence cited.';
                        return {
                            diagnosis: d.diagnosis + (d.icd10 && d.icd10 !== 'N/A' ? ` (${d.icd10})` : ''),
                            confidence: d.confidence,
                            evidence: evidenceText,
                            icd10: d.icd10
                        };
                    }),
                    warnings: data.critical_alerts && data.critical_alerts.length > 0
                        ? data.critical_alerts.join('\n')
                        : 'No critical drug interactions or allergy warnings identified.',
                    trends: data.longitudinal_trends && data.longitudinal_trends.length > 0
                        ? data.longitudinal_trends
                        : ['No longitudinal trends recognized.'],
                    steps: [
                        ...(data.recommended_workup || []).map((w: string) => `Workup: ${w}`),
                        ...(data.recommended_management || []).map((m: string) => `Management: ${m}`)
                    ],
                    treatment_pathway: data.treatment_pathway || {
                        immediate_next_steps: [],
                        short_term_management: [],
                        red_lines: []
                    },
                    clinical_reasoning: data.clinical_reasoning || '',
                    rare_clinical_reasoning: data.rare_clinical_reasoning || ''
                };
                
                if (mappedReport.steps.length === 0) {
                    mappedReport.steps = ['Monitor patient state regularly.'];
                }
                
                setSynthesisReport(mappedReport);
            } else {
                alert(payload.detail || 'AI Diagnostic Synthesis failed.');
            }
        } catch (err: any) {
            console.error('Synthesis failed:', err);
            alert(err.message || 'An error occurred during diagnostic synthesis.');
        } finally {
            setSynthesizing(false);
        }
    };

    const renderFormFields = () => {
        if (!activeSection) return null;
        const key = activeSection.key;

        const inputStyle: React.CSSProperties = {
            width: '100%', padding: '9px 12px',
            background: '#1e293b', border: '1px solid #334155',
            borderRadius: '7px', color: '#e2e8f0', fontSize: '13px',
            outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit',
            marginTop: '4px', marginBottom: '12px'
        };

        const labelStyle: React.CSSProperties = {
            display: 'block', fontSize: '11px', fontWeight: '600',
            color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.06em'
        };

        const textareaStyle: React.CSSProperties = {
            ...inputStyle, minHeight: '80px', resize: 'vertical'
        };

        const selectStyle: React.CSSProperties = {
            ...inputStyle, cursor: 'pointer', appearance: 'none',
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%2364748b' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`,
            backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center', paddingRight: '28px'
        };

        const updateField = (f: string, val: any) => {
            setFormData((prev: any) => ({ ...prev, [f]: val }));
        };

        switch (key) {
            case 'demographics':
                return (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div>
                            <label style={labelStyle}>Date of Birth</label>
                            <input type="date" style={inputStyle} value={formData.dateOfBirth || ''} onChange={(e) => updateField('dateOfBirth', e.target.value)} />
                        </div>
                        <div>
                            <label style={labelStyle}>Height (cm)</label>
                            <input type="number" placeholder="e.g. 175" style={inputStyle} value={formData.height || ''} onChange={(e) => updateField('height', e.target.value)} />
                        </div>
                        <div>
                            <label style={labelStyle}>Weight (kg)</label>
                            <input type="number" placeholder="e.g. 70" style={inputStyle} value={formData.weight || ''} onChange={(e) => updateField('weight', e.target.value)} />
                        </div>
                        <div>
                            <label style={labelStyle}>Blood Group</label>
                            <select style={selectStyle} value={formData.bloodGroup || ''} onChange={(e) => updateField('bloodGroup', e.target.value)}>
                                {['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'].map(o => <option key={o} value={o}>{o || '— Select —'}</option>)}
                            </select>
                        </div>
                        <div>
                            <label style={labelStyle}>Preferred Language</label>
                            <select style={selectStyle} value={formData.preferredLanguage || 'English'} onChange={(e) => updateField('preferredLanguage', e.target.value)}>
                                {['English', 'Urdu', 'Arabic', 'Spanish', 'French', 'Other'].map(o => <option key={o} value={o}>{o}</option>)}
                            </select>
                        </div>
                        <div>
                            <label style={labelStyle}>Occupation</label>
                            <input type="text" placeholder="e.g. Engineer" style={inputStyle} value={formData.occupation || ''} onChange={(e) => updateField('occupation', e.target.value)} />
                        </div>
                        <div>
                            <label style={labelStyle}>Phone</label>
                            <input type="text" placeholder="e.g. +123..." style={inputStyle} value={formData.contactPhone || ''} onChange={(e) => updateField('contactPhone', e.target.value)} />
                        </div>
                        <div style={{ gridColumn: '1 / -1' }}>
                            <label style={labelStyle}>Email</label>
                            <input type="email" placeholder="patient@example.com" style={inputStyle} value={formData.contactEmail || ''} onChange={(e) => updateField('contactEmail', e.target.value)} />
                        </div>
                    </div>
                );
            case 'history': {
                const diseases = formData.existingDiseases || [];
                return (
                    <div>
                        <p style={{ fontSize: '13px', color: '#64748b', marginTop: 0, marginBottom: '12px' }}>List existing clinical conditions:</p>
                        {diseases.map((d: any, idx: number) => (
                            <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 150px 36px', gap: '8px', marginBottom: '8px', alignItems: 'center' }}>
                                <input placeholder="Condition name" style={{...inputStyle, marginBottom: 0}} value={d.name || ''} onChange={(e) => {
                                    const u = [...diseases]; u[idx].name = e.target.value; updateField('existingDiseases', u);
                                }} />
                                <input placeholder="Duration (e.g. 2 yrs)" style={{...inputStyle, marginBottom: 0}} value={d.duration || ''} onChange={(e) => {
                                    const u = [...diseases]; u[idx].duration = e.target.value; updateField('existingDiseases', u);
                                }} />
                                <select style={{...selectStyle, marginBottom: 0}} value={d.controlStatus || d.severity || 'Controlled'} onChange={(e) => {
                                    const u = [...diseases]; u[idx].controlStatus = e.target.value; updateField('existingDiseases', u);
                                }}>
                                    {['Controlled', 'Partially Controlled', 'Poorly Controlled'].map(o => <option key={o} value={o}>{o}</option>)}
                                </select>
                                <button type="button" onClick={() => updateField('existingDiseases', diseases.filter((_: any, i: number) => i !== idx))} style={{ height: '36px', borderRadius: '7px', background: '#450a0a', border: '1px solid #ef444430', color: '#fca5a5', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
                            </div>
                        ))}
                        <button type="button" onClick={() => updateField('existingDiseases', [...diseases, { name: '', duration: '', controlStatus: 'Controlled' }])} style={{ padding: '8px 14px', borderRadius: '7px', background: '#1e293b', border: '1px solid #334155', color: '#cbd5e1', fontSize: '12px', cursor: 'pointer', marginTop: '6px' }}>+ Add Condition</button>
                    </div>
                );
            }
            case 'medications': {
                const meds = formData.medications || [];
                return (
                    <div>
                        <p style={{ fontSize: '13px', color: '#64748b', marginTop: 0, marginBottom: '12px' }}>List current medications:</p>
                        {meds.map((m: any, idx: number) => (
                            <div key={idx} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #1e293b', marginBottom: '8px', background: '#0a0f1e' }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                                    <div>
                                        <label style={labelStyle}>Medication Name</label>
                                        <input placeholder="Name" style={inputStyle} value={m.name || ''} onChange={(e) => {
                                            const u = [...meds]; u[idx].name = e.target.value; updateField('medications', u);
                                        }} />
                                    </div>
                                    <div>
                                        <label style={labelStyle}>Type</label>
                                        <select style={selectStyle} value={m.type || 'Prescription'} onChange={(e) => {
                                            const u = [...meds]; u[idx].type = e.target.value; updateField('medications', u);
                                        }}>
                                            {['Prescription', 'OTC', 'Supplement', 'Herbal'].map(o => <option key={o} value={o}>{o}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label style={labelStyle}>Dose</label>
                                        <input placeholder="e.g. 500mg" style={inputStyle} value={m.dose || ''} onChange={(e) => {
                                            const u = [...meds]; u[idx].dose = e.target.value; updateField('medications', u);
                                        }} />
                                    </div>
                                    <div>
                                        <label style={labelStyle}>Frequency</label>
                                        <input placeholder="e.g. Daily" style={inputStyle} value={m.frequency || ''} onChange={(e) => {
                                            const u = [...meds]; u[idx].frequency = e.target.value; updateField('medications', u);
                                        }} />
                                    </div>
                                    <div>
                                        <label style={labelStyle}>Route</label>
                                        <select style={selectStyle} value={m.route || 'Oral'} onChange={(e) => {
                                            const u = [...meds]; u[idx].route = e.target.value; updateField('medications', u);
                                        }}>
                                            {['Oral', 'IV', 'Inhaled', 'Topical', 'Subcutaneous', 'IM', 'Other'].map(o => <option key={o} value={o}>{o}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label style={labelStyle}>Duration</label>
                                        <input placeholder="e.g. 3 months, continuous" style={inputStyle} value={m.duration || ''} onChange={(e) => {
                                            const u = [...meds]; u[idx].duration = e.target.value; updateField('medications', u);
                                        }} />
                                    </div>
                                    <div>
                                        <label style={labelStyle}>Start Date</label>
                                        <input type="date" style={inputStyle} value={m.startDate || ''} onChange={(e) => {
                                            const u = [...meds]; u[idx].startDate = e.target.value; updateField('medications', u);
                                        }} />
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
                                        <button type="button" onClick={() => updateField('medications', meds.filter((_: any, i: number) => i !== idx))} style={{ width: '100%', padding: '9px', borderRadius: '7px', background: '#450a0a', border: '1px solid #ef444430', color: '#fca5a5', cursor: 'pointer', marginBottom: '12px' }}>Remove</button>
                                    </div>
                                </div>
                            </div>
                        ))}
                        <button type="button" onClick={() => updateField('medications', [...meds, { name: '', type: 'Prescription', dose: '', frequency: '', startDate: '', route: 'Oral', duration: '' }])} style={{ padding: '8px 14px', borderRadius: '7px', background: '#1e293b', border: '1px solid #334155', color: '#cbd5e1', fontSize: '12px', cursor: 'pointer' }}>+ Add Medication</button>
                    </div>
                );
            }
            case 'allergies': {
                const algs = formData.allergies || [];
                return (
                    <div>
                        <p style={{ fontSize: '13px', color: '#64748b', marginTop: 0, marginBottom: '12px' }}>List allergies:</p>
                        {algs.map((a: any, idx: number) => (
                            <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 120px 1fr 36px', gap: '8px', marginBottom: '8px', alignItems: 'center' }}>
                                <input placeholder="Allergen (e.g. Penicillin)" style={{...inputStyle, marginBottom: 0}} value={a.allergen || ''} onChange={(e) => {
                                    const u = [...algs]; u[idx].allergen = e.target.value; updateField('allergies', u);
                                }} />
                                <select style={{...selectStyle, marginBottom: 0}} value={a.type || 'Drug'} onChange={(e) => {
                                    const u = [...algs]; u[idx].type = e.target.value; updateField('allergies', u);
                                }}>
                                    {['Drug', 'Food', 'Environmental', 'Other'].map(o => <option key={o} value={o}>{o}</option>)}
                                </select>
                                <input placeholder="Reaction (e.g. Rash)" style={{...inputStyle, marginBottom: 0}} value={a.reaction || ''} onChange={(e) => {
                                    const u = [...algs]; u[idx].reaction = e.target.value; updateField('allergies', u);
                                }} />
                                <button type="button" onClick={() => updateField('allergies', algs.filter((_: any, i: number) => i !== idx))} style={{ height: '36px', borderRadius: '7px', background: '#450a0a', border: '1px solid #ef444430', color: '#fca5a5', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
                            </div>
                        ))}
                        <button type="button" onClick={() => updateField('allergies', [...algs, { allergen: '', type: 'Drug', reaction: '' }])} style={{ padding: '8px 14px', borderRadius: '7px', background: '#1e293b', border: '1px solid #334155', color: '#cbd5e1', fontSize: '12px', cursor: 'pointer', marginTop: '6px' }}>+ Add Allergy</button>
                    </div>
                );
            }
            case 'surgical_history': {
                const surgs = formData.surgeries || [];
                return (
                    <div>
                        <p style={{ fontSize: '13px', color: '#64748b', marginTop: 0, marginBottom: '12px' }}>List past surgical procedures:</p>
                        {surgs.map((s: any, idx: number) => (
                            <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 100px 2fr 36px', gap: '8px', marginBottom: '8px', alignItems: 'center' }}>
                                <input placeholder="Procedure name" style={{...inputStyle, marginBottom: 0}} value={s.type || ''} onChange={(e) => {
                                    const u = [...surgs]; u[idx].type = e.target.value; updateField('surgeries', u);
                                }} />
                                <input type="number" placeholder="Year" style={{...inputStyle, marginBottom: 0}} value={s.year || ''} onChange={(e) => {
                                    const u = [...surgs]; u[idx].year = e.target.value; updateField('surgeries', u);
                                }} />
                                <input placeholder="Notes / Complications" style={{...inputStyle, marginBottom: 0}} value={s.notes || ''} onChange={(e) => {
                                    const u = [...surgs]; u[idx].notes = e.target.value; updateField('surgeries', u);
                                }} />
                                <button type="button" onClick={() => updateField('surgeries', surgs.filter((_: any, i: number) => i !== idx))} style={{ height: '36px', borderRadius: '7px', background: '#450a0a', border: '1px solid #ef444430', color: '#fca5a5', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
                            </div>
                        ))}
                        <button type="button" onClick={() => updateField('surgeries', [...surgs, { type: '', year: '', notes: '' }])} style={{ padding: '8px 14px', borderRadius: '7px', background: '#1e293b', border: '1px solid #334155', color: '#cbd5e1', fontSize: '12px', cursor: 'pointer', marginTop: '6px' }}>+ Add Surgery</button>
                    </div>
                );
            }
            case 'family_history': {
                const renderCheck = (f: string, label: string) => {
                    const checked = !!formData[f];
                    return (
                        <label key={f} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', padding: '8px 0', borderBottom: '1px solid #1e293b' }}>
                            <input type="checkbox" checked={checked} onChange={(e) => updateField(f, e.target.checked)} style={{ width: '16px', height: '16px', cursor: 'pointer' }} />
                            <span style={{ fontSize: '13px', color: '#cbd5e1' }}>{label}</span>
                        </label>
                    );
                };
                return (
                    <div>
                        <p style={{ fontSize: '13px', color: '#64748b', marginTop: 0, marginBottom: '12px' }}>Check conditions in close relatives:</p>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '16px' }}>
                            {renderCheck('heartDisease', 'Heart Disease')}
                            {renderCheck('hypertension', 'Hypertension')}
                            {renderCheck('diabetes', 'Diabetes')}
                            {renderCheck('cancer', 'Cancer')}
                            {renderCheck('stroke', 'Stroke')}
                            {renderCheck('geneticDisorders', 'Genetic Disorders')}
                        </div>
                        <label style={labelStyle}>Additional Family History Notes</label>
                        <textarea style={textareaStyle} placeholder="Any other relevant details..." value={formData.notes || ''} onChange={(e) => updateField('notes', e.target.value)} />
                    </div>
                );
            }
            case 'lifestyle':
                return (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div>
                            <label style={labelStyle}>Smoking Status</label>
                            <select style={selectStyle} value={formData.smoking || 'Never'} onChange={(e) => updateField('smoking', e.target.value)}>
                                {['Never', 'Former', 'Current (Light)', 'Current (Heavy)'].map(o => <option key={o} value={o}>{o}</option>)}
                            </select>
                        </div>
                        <div>
                            <label style={labelStyle}>Alcohol Consumption</label>
                            <select style={selectStyle} value={formData.alcohol || 'Never'} onChange={(e) => updateField('alcohol', e.target.value)}>
                                {['Never', 'Occasional', 'Moderate', 'Heavy'].map(o => <option key={o} value={o}>{o}</option>)}
                            </select>
                        </div>
                        <div>
                            <label style={labelStyle}>Physical Activity</label>
                            <select style={selectStyle} value={formData.physicalActivity || 'Sedentary'} onChange={(e) => updateField('physicalActivity', e.target.value)}>
                                {['Sedentary', 'Light', 'Moderate', 'Active', 'Very Active'].map(o => <option key={o} value={o}>{o}</option>)}
                            </select>
                        </div>
                        <div>
                            <label style={labelStyle}>Stress Level</label>
                            <select style={selectStyle} value={formData.stressLevel || 'Low'} onChange={(e) => updateField('stressLevel', e.target.value)}>
                                {['Low', 'Moderate', 'High', 'Very High'].map(o => <option key={o} value={o}>{o}</option>)}
                            </select>
                        </div>
                        <div>
                            <label style={labelStyle}>Diet Pattern</label>
                            <input placeholder="e.g. Vegetarian" style={inputStyle} value={formData.diet || ''} onChange={(e) => updateField('diet', e.target.value)} />
                        </div>
                        <div>
                            <label style={labelStyle}>Sleep Pattern</label>
                            <input placeholder="e.g. 7 hours, sound" style={inputStyle} value={formData.sleepPattern || ''} onChange={(e) => updateField('sleepPattern', e.target.value)} />
                        </div>
                    </div>
                );
            case 'reproductive_health':
                return (
                    <div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                            <div>
                                <label style={labelStyle}>Pregnancy Status</label>
                                <select style={selectStyle} value={formData.pregnancyStatus || 'N/A'} onChange={(e) => updateField('pregnancyStatus', e.target.value)}>
                                    {['N/A', 'Not Pregnant', 'Pregnant', 'Postpartum', 'Unknown'].map(o => <option key={o} value={o}>{o}</option>)}
                                </select>
                            </div>
                            <div>
                                <label style={labelStyle}>Menopause Status</label>
                                <select style={selectStyle} value={formData.menopauseStatus || 'N/A'} onChange={(e) => updateField('menopauseStatus', e.target.value)}>
                                    {['N/A', 'Pre-menopausal', 'Peri-menopausal', 'Post-menopausal'].map(o => <option key={o} value={o}>{o}</option>)}
                                </select>
                            </div>
                            <div>
                                <label style={labelStyle}>Menstrual History</label>
                                <input placeholder="e.g. Regular 28-day cycle" style={inputStyle} value={formData.menstrualHistory || ''} onChange={(e) => updateField('menstrualHistory', e.target.value)} />
                            </div>
                            <div>
                                <label style={labelStyle}>Contraceptive Use</label>
                                <input placeholder="e.g. Oral Pill, IUD, None" style={inputStyle} value={formData.contraceptiveUse || ''} onChange={(e) => updateField('contraceptiveUse', e.target.value)} />
                            </div>
                            <div>
                                <label style={labelStyle}>Contraceptive Duration</label>
                                <input placeholder="e.g. 6 months, 2 years" style={inputStyle} value={formData.contraceptiveDuration || ''} onChange={(e) => updateField('contraceptiveDuration', e.target.value)} />
                            </div>
                            <div>
                                <label style={labelStyle}>Sexually Active?</label>
                                <select style={selectStyle} value={formData.sexuallyActive || 'No'} onChange={(e) => updateField('sexuallyActive', e.target.value)}>
                                    {['No', 'Yes', 'Unknown'].map(o => <option key={o} value={o}>{o}</option>)}
                                </select>
                            </div>
                        </div>

                        {formData.sexuallyActive === 'Yes' && (
                            <div style={{ borderTop: '1px solid #1e293b', marginTop: '16px', paddingTop: '16px' }}>
                                <h4 style={{ margin: '0 0 12px', fontSize: '12px', color: '#ec4899', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Sexual History (Confidential)</h4>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                    <div>
                                        <label style={labelStyle}>Sexual Orientation</label>
                                        <input placeholder="e.g. Heterosexual, Homosexual" style={inputStyle} value={formData.sexualOrientation || ''} onChange={(e) => updateField('sexualOrientation', e.target.value)} />
                                    </div>
                                    <div>
                                        <label style={labelStyle}>Number of Partners (Last 12m)</label>
                                        <input type="number" placeholder="e.g. 1" style={inputStyle} value={formData.partnerCount || ''} onChange={(e) => updateField('partnerCount', e.target.value)} />
                                    </div>
                                    <div>
                                        <label style={labelStyle}>Barrier Protection</label>
                                        <select style={selectStyle} value={formData.barrierProtection || 'N/A'} onChange={(e) => updateField('barrierProtection', e.target.value)}>
                                            {['Always', 'Sometimes', 'Never', 'N/A'].map(o => <option key={o} value={o}>{o}</option>)}
                                        </select>
                                    </div>
                                    <div>
                                        <label style={labelStyle}>History of STIs</label>
                                        <input placeholder="e.g. None, Chlamydia (2021)" style={inputStyle} value={formData.stiHistory || ''} onChange={(e) => updateField('stiHistory', e.target.value)} />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                );
            case 'vaccinations': {
                const renderVaccineCheck = (f: string, label: string) => {
                    const checked = !!formData[f];
                    return (
                        <label key={f} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', padding: '8px 0', borderBottom: '1px solid #1e293b' }}>
                            <input type="checkbox" checked={checked} onChange={(e) => updateField(f, e.target.checked)} style={{ width: '16px', height: '16px', cursor: 'pointer' }} />
                            <span style={{ fontSize: '13px', color: '#cbd5e1' }}>{label}</span>
                        </label>
                    );
                };
                return (
                    <div>
                        <p style={{ fontSize: '13px', color: '#64748b', marginTop: 0, marginBottom: '12px' }}>Check completed immunizations:</p>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '16px' }}>
                            {renderVaccineCheck('covid', 'COVID-19')}
                            {renderVaccineCheck('flu', 'Influenza (Flu)')}
                            {renderVaccineCheck('tetanus', 'Tetanus')}
                            {renderVaccineCheck('hepatitis', 'Hepatitis')}
                        </div>
                        <label style={labelStyle}>Vaccination Notes</label>
                        <textarea style={textareaStyle} placeholder="Any other detail, missing vaccines, booster info..." value={formData.notes || ''} onChange={(e) => updateField('notes', e.target.value)} />
                    </div>
                );
            }
            case 'baseline_measurements':
                return (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div>
                            <label style={labelStyle}>Blood Pressure</label>
                            <input placeholder="e.g. 120/80 mmHg" style={inputStyle} value={formData.bloodPressure || ''} onChange={(e) => updateField('bloodPressure', e.target.value)} />
                        </div>
                        <div>
                            <label style={labelStyle}>Blood Sugar</label>
                            <input placeholder="e.g. 5.4 mmol/L" style={inputStyle} value={formData.bloodSugar || ''} onChange={(e) => updateField('bloodSugar', e.target.value)} />
                        </div>
                        <div>
                            <label style={labelStyle}>Cholesterol</label>
                            <input placeholder="e.g. 180 mg/dL" style={inputStyle} value={formData.cholesterol || ''} onChange={(e) => updateField('cholesterol', e.target.value)} />
                        </div>
                        <div>
                            <label style={labelStyle}>Heart Rate</label>
                            <input placeholder="e.g. 72 bpm" style={inputStyle} value={formData.heartRate || ''} onChange={(e) => updateField('heartRate', e.target.value)} />
                        </div>
                    </div>
                );
            case 'chief_complaint':
                return (
                    <div>
                        <label style={labelStyle}>Chief Complaint & HPI *</label>
                        <textarea style={textareaStyle} placeholder="Primary symptom description, progression..." required value={formData.complaint || ''} onChange={(e) => updateField('complaint', e.target.value)} />
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '8px' }}>
                            <div>
                                <label style={labelStyle}>Duration</label>
                                <input placeholder="e.g. 3 days" style={inputStyle} value={formData.duration || ''} onChange={(e) => updateField('duration', e.target.value)} />
                            </div>
                            <div>
                                <label style={labelStyle}>Onset</label>
                                <input placeholder="e.g. Sudden" style={inputStyle} value={formData.onset || ''} onChange={(e) => updateField('onset', e.target.value)} />
                            </div>
                        </div>
                    </div>
                );
            case 'examinations':
                return (
                    <div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                            <div>
                                <label style={labelStyle}>Vitals Summary</label>
                                <input placeholder="BP: 120/80, Temp: 98.6F, RR: 16" style={inputStyle} value={formData.vitals || ''} onChange={(e) => updateField('vitals', e.target.value)} />
                            </div>
                            <div>
                                <label style={labelStyle}>General Appearance</label>
                                <input placeholder="Well-nourished, alert, oriented" style={inputStyle} value={formData.generalAppearance || ''} onChange={(e) => updateField('generalAppearance', e.target.value)} />
                            </div>
                        </div>
                        <label style={labelStyle}>Systemic and Local Findings</label>
                        <textarea style={textareaStyle} placeholder="Chest clear, abdomen soft, local tenderness..." value={formData.systemicFindings || ''} onChange={(e) => updateField('systemicFindings', e.target.value)} />
                    </div>
                );
            case 'blood_transfusion': {
                const transfusions = formData.transfusions || [];
                return (
                    <div>
                        <p style={{ fontSize: '13px', color: '#64748b', marginTop: 0, marginBottom: '16px' }}>Record previous blood transfusions and any transfusion reactions.</p>
                        <div style={{ marginBottom: '16px' }}>
                            <label style={labelStyle}>Has history of blood transfusions?</label>
                            <select style={selectStyle} value={formData.hasTransfusions || 'No'} onChange={(e) => updateField('hasTransfusions', e.target.value)}>
                                {['No', 'Yes', 'Unknown'].map(o => <option key={o} value={o}>{o}</option>)}
                            </select>
                        </div>
                        {formData.hasTransfusions === 'Yes' && (
                            <div style={{ borderTop: '1px solid #1e293b', marginTop: '16px', paddingTop: '16px' }}>
                                <h4 style={{ margin: '0 0 12px', fontSize: '12px', color: '#818cf8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Transfusion Entries</h4>
                                {transfusions.map((t: any, idx: number) => (
                                    <div key={idx} style={{ padding: '14px', borderRadius: '10px', border: '1px solid #1e293b', marginBottom: '10px', background: '#0a0f1e' }}>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                            <div>
                                                <label style={labelStyle}>Date of Transfusion</label>
                                                <input style={inputStyle} type="date" value={t.date || ''} onChange={(e) => {
                                                    const u = [...transfusions]; u[idx].date = e.target.value; updateField('transfusions', u);
                                                }} />
                                            </div>
                                            <div>
                                                <label style={labelStyle}>Product Type</label>
                                                <select style={selectStyle} value={t.productType || 'Packed Red Blood Cells (PRBC)'} onChange={(e) => {
                                                    const u = [...transfusions]; u[idx].productType = e.target.value; updateField('transfusions', u);
                                                }}>
                                                    {['Packed Red Blood Cells (PRBC)', 'Fresh Frozen Plasma (FFP)', 'Platelets', 'Cryoprecipitate', 'Whole Blood', 'Other'].map(o => <option key={o} value={o}>{o}</option>)}
                                                </select>
                                            </div>
                                            <div>
                                                <label style={labelStyle}>Indication</label>
                                                <input style={inputStyle} placeholder="e.g. Acute blood loss, anemia" value={t.indication || ''} onChange={(e) => {
                                                    const u = [...transfusions]; u[idx].indication = e.target.value; updateField('transfusions', u);
                                                }} />
                                            </div>
                                            <div>
                                                <label style={labelStyle}>Reaction Type</label>
                                                <select style={selectStyle} value={t.reaction || 'None'} onChange={(e) => {
                                                    const u = [...transfusions]; u[idx].reaction = e.target.value; updateField('transfusions', u);
                                                }}>
                                                    {['None', 'Allergic (mild)', 'Febrile non-hemolytic', 'Acute hemolytic', 'TRALI', 'TACO', 'Other'].map(o => <option key={o} value={o}>{o}</option>)}
                                                </select>
                                            </div>
                                            <div style={{ gridColumn: '1 / -1' }}>
                                                <label style={labelStyle}>Reaction Details / Symptoms</label>
                                                <input style={inputStyle} placeholder="e.g. Hive breakout, fever of 101F, dyspnea" value={t.reactionDetails || ''} onChange={(e) => {
                                                    const u = [...transfusions]; u[idx].reactionDetails = e.target.value; updateField('transfusions', u);
                                                }} />
                                            </div>
                                            <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
                                                <button type="button" onClick={() => {
                                                    const u = transfusions.filter((_: any, i: number) => i !== idx); updateField('transfusions', u);
                                                }} style={{ padding: '6px 14px', borderRadius: '7px', background: '#450a0a', border: '1px solid #ef444430', color: '#fca5a5', cursor: 'pointer', fontSize: '12px' }}>Remove Entry</button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                <button type="button" onClick={() => {
                                    const u = [...transfusions, { date: '', productType: 'Packed Red Blood Cells (PRBC)', indication: '', reaction: 'None', reactionDetails: '' }];
                                    updateField('transfusions', u);
                                }} style={{ padding: '8px 14px', borderRadius: '7px', background: '#1e293b', border: '1px solid #334155', color: '#cbd5e1', fontSize: '12px', cursor: 'pointer' }}>+ Add Transfusion Entry</button>
                            </div>
                        )}
                    </div>
                );
            }
            default:
                return null;
        }
    };

    // Filter properties for demographics and lists
    const comorbidities = patient.clinicalRecords?.find(r => r.fieldType === 'history')?.content?.existingDiseases || [];
    const medications = patient.clinicalRecords?.find(r => r.fieldType === 'medications')?.content?.medications || [];
    const allergies = patient.clinicalRecords?.find(r => r.fieldType === 'allergies')?.content?.allergies || [];
    const demographics = patient.clinicalRecords?.find(r => r.fieldType === 'demographics')?.content || {};

    return (
        <div style={{ 
            display: 'flex', 
            flexDirection: 'column',
            gap: '24px', 
            height: 'calc(100vh - 120px)', 
            color: '#e2e8f0',
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
            overflowY: 'auto',
            paddingBottom: '32px',
            boxSizing: 'border-box',
            paddingRight: '8px',
            animation: 'fadeIn 0.3s ease-out'
        }}>
            {/* TOP SECTION: HORIZONTAL DEMOGRAPHICS & PROFILE HEADER */}
            <header style={{
                background: '#0f172a',
                border: '1px solid #1e293b',
                borderRadius: '16px',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                padding: '20px',
                gap: '16px',
                boxSizing: 'border-box',
                alignItems: 'stretch'
            }}>
                {/* 1. Header Avatar & Profile */}
                <div style={{ 
                    display: 'flex', 
                    flexDirection: 'column', 
                    gap: '12px', 
                    padding: '16px', 
                    background: '#0a0f1e40', 
                    borderRadius: '12px', 
                    border: '1px solid #1e293b60',
                    justifyContent: 'space-between',
                    minHeight: '150px'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
                        <div style={{
                            width: '48px', height: '48px', borderRadius: '12px',
                            background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: '16px', fontWeight: '800', color: 'white', flexShrink: 0,
                            boxShadow: '0 4px 12px rgba(99,102,241,0.3)'
                        }}>{pInitials}</div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: '700', color: '#f1f5f9', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {patient.name}
                            </h2>
                            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {patient.sex} · {patient.age} yrs
                            </p>
                        </div>
                    </div>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: 'auto' }}>
                        <div style={{ fontSize: '11px', color: '#475569', lineHeight: '1.4' }}>
                            ID: {patient.id.substring(0, 8)}...<br/>
                            Registered: {createdDate}
                        </div>
                        <button
                            onClick={handleDeletePatient}
                            disabled={deleting}
                            style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#ef4444aa',
                                fontSize: '11px',
                                cursor: deleting ? 'not-allowed' : 'pointer',
                                padding: '4px 0',
                                textAlign: 'left',
                                textDecoration: 'underline',
                                transition: 'color 0.15s',
                                width: 'fit-content'
                            }}
                            onMouseEnter={e => e.currentTarget.style.color = '#ef4444'}
                            onMouseLeave={e => e.currentTarget.style.color = '#ef4444aa'}
                            title="Delete Patient Profile"
                        >
                            {deleting ? 'Deleting Patient...' : '⚠️ Delete Patient Record'}
                        </button>
                    </div>
                </div>

                {/* 2. Demographics */}
                <div style={{ 
                    display: 'flex', 
                    flexDirection: 'column', 
                    gap: '10px', 
                    padding: '16px', 
                    background: '#0a0f1e40', 
                    borderRadius: '12px', 
                    border: '1px solid #1e293b60' 
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1e293b40', paddingBottom: '6px' }}>
                        <span style={{ fontSize: '11px', fontWeight: '700', color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Demographics</span>
                        <button 
                            onClick={() => setActiveSection(CLINICAL_SECTIONS.find(s => s.key === 'demographics')!)}
                            style={{ background: '#1e293b', border: '1px solid #334155', color: '#60a5fa', fontSize: '11px', cursor: 'pointer', fontWeight: '600', padding: '3px 10px', borderRadius: '6px' }}
                        >Edit</button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontSize: '12px' }}>
                        <div><span style={{ color: '#64748b' }}>DOB: </span><span style={{ color: '#e2e8f0', fontWeight: '500' }}>{demographics.dateOfBirth || '—'}</span></div>
                        <div><span style={{ color: '#64748b' }}>Blood: </span><span style={{ color: '#e2e8f0', fontWeight: '500' }}>{demographics.bloodGroup || '—'}</span></div>
                        <div><span style={{ color: '#64748b' }}>Height: </span><span style={{ color: '#e2e8f0', fontWeight: '500' }}>{demographics.height ? `${demographics.height} cm` : '—'}</span></div>
                        <div><span style={{ color: '#64748b' }}>Weight: </span><span style={{ color: '#e2e8f0', fontWeight: '500' }}>{demographics.weight ? `${demographics.weight} kg` : '—'}</span></div>
                        <div style={{ gridColumn: '1 / -1' }}><span style={{ color: '#64748b' }}>Job: </span><span style={{ color: '#e2e8f0', fontWeight: '500' }}>{demographics.occupation || '—'}</span></div>
                        <div style={{ gridColumn: '1 / -1' }}><span style={{ color: '#64748b' }}>Lang: </span><span style={{ color: '#e2e8f0', fontWeight: '500' }}>{demographics.preferredLanguage || '—'}</span></div>
                    </div>
                </div>

                {/* 3. Medical History, Medications, Allergies Highlights */}
                <div style={{ 
                    display: 'grid', 
                    gridTemplateColumns: '1fr 1fr', 
                    gap: '12px', 
                    padding: '16px', 
                    background: '#0a0f1e40', 
                    borderRadius: '12px', 
                    border: '1px solid #1e293b60', 
                    overflowY: 'auto'
                }}>
                    {/* Comorbidities */}
                    <div style={{ fontSize: '12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1e293b40', paddingBottom: '6px', marginBottom: '6px' }}>
                            <span style={{ fontSize: '10px', fontWeight: '700', color: '#6366f1', textTransform: 'uppercase', letterSpacing: '0.05em' }}>History</span>
                            <button 
                                onClick={() => setActiveSection(CLINICAL_SECTIONS.find(s => s.key === 'history')!)}
                                style={{ background: 'transparent', border: 'none', color: '#60a5fa', fontSize: '10px', cursor: 'pointer', fontWeight: '600', padding: 0 }}
                            >Edit</button>
                        </div>
                        {comorbidities.length === 0 ? (
                            <span style={{ color: '#475569', fontSize: '11px' }}>None</span>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                {comorbidities.slice(0, 3).map((c: any, i: number) => (
                                    <span key={i} style={{ color: '#cbd5e1', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={`${c.name} (${c.controlStatus || c.severity || 'Controlled'})`}>
                                        • {c.name} <span style={{ color: '#6366f1', fontSize: '10px' }}>({c.controlStatus || c.severity || 'Controlled'})</span>
                                    </span>
                                ))}
                                {comorbidities.length > 3 && <span style={{ color: '#64748b', fontSize: '10px' }}>+{comorbidities.length - 3} more</span>}
                            </div>
                        )}
                    </div>

                    {/* Medications & Allergies combo */}
                    <div style={{ fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1e293b40', paddingBottom: '4px', marginBottom: '4px' }}>
                                <span style={{ fontSize: '10px', fontWeight: '700', color: '#8b5cf6', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Meds</span>
                                <button 
                                    onClick={() => setActiveSection(CLINICAL_SECTIONS.find(s => s.key === 'medications')!)}
                                    style={{ background: 'transparent', border: 'none', color: '#60a5fa', fontSize: '10px', cursor: 'pointer', fontWeight: '600', padding: 0 }}
                                >Edit</button>
                            </div>
                            {medications.length === 0 ? (
                                <span style={{ color: '#475569', fontSize: '11px' }}>None</span>
                            ) : (
                                <div style={{ color: '#cbd5e1', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {medications.slice(0, 2).map((m: any) => m.name).join(', ')}
                                    {medications.length > 2 && '...'}
                                </div>
                            )}
                        </div>

                        <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1e293b40', paddingBottom: '4px', marginBottom: '4px' }}>
                                <span style={{ fontSize: '10px', fontWeight: '700', color: '#ef4444', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Allergies</span>
                                <button 
                                    onClick={() => setActiveSection(CLINICAL_SECTIONS.find(s => s.key === 'allergies')!)}
                                    style={{ background: 'transparent', border: 'none', color: '#60a5fa', fontSize: '10px', cursor: 'pointer', fontWeight: '600', padding: 0 }}
                                >Edit</button>
                            </div>
                            {allergies.length === 0 ? (
                                <span style={{ color: '#475569', fontSize: '11px' }}>NKDA</span>
                            ) : (
                                <div style={{ color: '#fca5a5', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {allergies.slice(0, 2).map((a: any) => a.allergen).join(', ')}
                                    {allergies.length > 2 && '...'}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* 4. Full Medical Record List (Compact grid of small badges) */}
                <div style={{ 
                    display: 'flex', 
                    flexDirection: 'column', 
                    gap: '8px', 
                    padding: '16px', 
                    background: '#0a0f1e40', 
                    borderRadius: '12px', 
                    border: '1px solid #1e293b60' 
                }}>
                    <span style={{ fontSize: '10px', fontWeight: '700', color: '#0ea5e9', textTransform: 'uppercase', letterSpacing: '0.07em', borderBottom: '1px solid #1e293b40', paddingBottom: '6px' }}>Clinical Record Access</span>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', overflowY: 'auto', maxHeight: '110px', paddingRight: '4px' }}>
                        {CLINICAL_SECTIONS.filter(s => !['demographics', 'history', 'medications', 'allergies'].includes(s.key)).map(section => {
                            const record = patient.clinicalRecords?.find(r => r.fieldType === section.key);
                            return (
                                <button
                                    key={section.key}
                                    onClick={() => setActiveSection(section)}
                                    style={{
                                        display: 'flex', alignItems: 'center', gap: '6px',
                                        background: '#1e293b50', border: '1px solid #1e293b',
                                        borderRadius: '6px', padding: '4px 6px',
                                        cursor: 'pointer', textAlign: 'left', width: '100%',
                                        transition: 'all 0.15s', minWidth: 0
                                    }}
                                    onMouseEnter={e => { e.currentTarget.style.background = '#1e293b'; e.currentTarget.style.borderColor = '#334155'; }}
                                    onMouseLeave={e => { e.currentTarget.style.background = '#1e293b50'; e.currentTarget.style.borderColor = '#1e293b'; }}
                                >
                                    <span style={{ fontSize: '11px', flexShrink: 0 }}>{section.icon}</span>
                                    <span style={{ fontSize: '10px', fontWeight: '500', color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 }}>
                                        {section.label}
                                    </span>
                                    {record && <span style={{ fontSize: '9px', color: '#10b981', flexShrink: 0, fontWeight: '800' }}>✓</span>}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </header>

            {/* MIDDLE SECTION: Forms Section (Visits & Lab Upload Side-by-Side Columns) */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '24px',
                alignItems: 'stretch'
            }}>
                {/* ── LEFT COLUMN: RECORD VISIT NOTE ── */}
                <div style={{
                    background: '#0f172a', border: '1px solid #1e293b',
                    borderRadius: '16px', display: 'flex', flexDirection: 'column',
                    padding: '20px', boxSizing: 'border-box'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid #1e293b', paddingBottom: '14px', marginBottom: '16px' }}>
                        <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            ✍️ Record Visit Note
                        </h3>
                    </div>

                    <form onSubmit={handleVisitEncounterSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1 }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                            <div>
                                <label htmlFor="visit-type-select" style={{ fontSize: '12px', color: '#64748b', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.03em' }}>Visit Type</label>
                                <select 
                                    id="visit-type-select"
                                    value={visitType} 
                                    onChange={(e) => setVisitType(e.target.value)}
                                    style={{ width: '100%', padding: '8px', background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#cbd5e1', fontSize: '12px', outline: 'none', cursor: 'pointer', boxSizing: 'border-box', marginTop: '4px' }}
                                >
                                    <option value="Routine Checkup">Routine Checkup</option>
                                    <option value="Follow-up Visit">Follow-up Visit</option>
                                    <option value="Urgent Care Visit">Urgent Care Visit</option>
                                    <option value="Lab Report Review">Lab Report Review</option>
                                    <option value="Specialist Referral">Specialist Referral</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="visit-date-input" style={{ fontSize: '12px', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Visit Date & Time</label>
                                <input 
                                    id="visit-date-input"
                                    type="datetime-local" 
                                    value={visitDate} 
                                    onChange={(e) => setVisitDate(e.target.value)}
                                    style={{ width: '100%', padding: '7px', background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#cbd5e1', fontSize: '12px', outline: 'none', boxSizing: 'border-box', marginTop: '4px' }}
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="visit-complaint-textarea" style={{ fontSize: '12px', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Chief Complaint / Visit Reason *</label>
                            <textarea 
                                id="visit-complaint-textarea"
                                placeholder="Enter primary symptoms or reason for visit..." 
                                value={visitComplaint} 
                                onChange={(e) => setVisitComplaint(e.target.value)}
                                style={{ width: '100%', minHeight: '60px', padding: '8px 12px', background: '#020617', border: '1px solid #1e293b', borderRadius: '8px', color: '#cbd5e1', fontSize: '12px', outline: 'none', resize: 'vertical', boxSizing: 'border-box', marginTop: '4px' }}
                                required
                            />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                            <div>
                                <label htmlFor="visit-onset-input" style={{ fontSize: '12px', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Onset</label>
                                <input 
                                    id="visit-onset-input"
                                    type="text" 
                                    placeholder="e.g. Sudden, gradual" 
                                    value={onset} 
                                    onChange={(e) => setOnset(e.target.value)}
                                    style={{ width: '100%', padding: '8px 12px', background: '#020617', border: '1px solid #1e293b', borderRadius: '8px', color: '#cbd5e1', fontSize: '12px', outline: 'none', boxSizing: 'border-box', marginTop: '4px' }}
                                />
                            </div>
                            <div>
                                <label htmlFor="visit-duration-input" style={{ fontSize: '12px', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Duration</label>
                                <input 
                                    id="visit-duration-input"
                                    type="text" 
                                    placeholder="e.g. 3 days, 2 weeks" 
                                    value={duration} 
                                    onChange={(e) => setDuration(e.target.value)}
                                    style={{ width: '100%', padding: '8px 12px', background: '#020617', border: '1px solid #1e293b', borderRadius: '8px', color: '#cbd5e1', fontSize: '12px', outline: 'none', boxSizing: 'border-box', marginTop: '4px' }}
                                />
                            </div>
                            <div>
                                <label htmlFor="visit-severity-select" style={{ fontSize: '12px', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Severity</label>
                                <select 
                                    id="visit-severity-select"
                                    value={severity} 
                                    onChange={(e) => setSeverity(e.target.value)}
                                    style={{ width: '100%', padding: '7px 10px', background: '#020617', border: '1px solid #1e293b', borderRadius: '8px', color: '#cbd5e1', fontSize: '12px', outline: 'none', cursor: 'pointer', boxSizing: 'border-box', marginTop: '4px' }}
                                >
                                    <option value="Mild">Mild</option>
                                    <option value="Moderate">Moderate</option>
                                    <option value="Severe">Severe</option>
                                </select>
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                            <div>
                                <label htmlFor="visit-associated-symptoms-input" style={{ fontSize: '12px', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Associated Symptoms</label>
                                <input 
                                    id="visit-associated-symptoms-input"
                                    type="text" 
                                    placeholder="e.g. Nausea, headache" 
                                    value={associatedSymptoms} 
                                    onChange={(e) => setAssociatedSymptoms(e.target.value)}
                                    style={{ width: '100%', padding: '8px 12px', background: '#020617', border: '1px solid #1e293b', borderRadius: '8px', color: '#cbd5e1', fontSize: '12px', outline: 'none', boxSizing: 'border-box', marginTop: '4px' }}
                                />
                            </div>
                            <div>
                                <label htmlFor="visit-modifying-factors-input" style={{ fontSize: '12px', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Modifying Factors</label>
                                <input 
                                    id="visit-modifying-factors-input"
                                    type="text" 
                                    placeholder="e.g. Rest, warm water" 
                                    value={modifyingFactors} 
                                    onChange={(e) => setModifyingFactors(e.target.value)}
                                    style={{ width: '100%', padding: '8px 12px', background: '#020617', border: '1px solid #1e293b', borderRadius: '8px', color: '#cbd5e1', fontSize: '12px', outline: 'none', boxSizing: 'border-box', marginTop: '4px' }}
                                />
                            </div>
                        </div>

                        <div>
                            <label style={{ fontSize: '12px', color: '#38bdf8', fontWeight: '700', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px', letterSpacing: '0.03em' }}>
                                <span style={{ fontSize: '14px' }}>💓</span> Vitals
                            </label>
                            <div style={{ padding: '12px', background: '#020617', border: '1px solid #1e293b', borderRadius: '10px' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 1fr', gap: '8px' }}>
                                <div>
                                    <span style={{ display: 'block', fontSize: '10px', color: '#64748b', fontWeight: '600', marginBottom: '4px', textAlign: 'center' }}>BP (Sys/Dia)</span>
                                    <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                                        <input 
                                            id="visit-bp-sys-input"
                                            type="text" 
                                            placeholder="Sys" 
                                            value={bpSys} 
                                            onChange={(e) => setBpSys(e.target.value)}
                                            style={{ width: '100%', padding: '7px', background: '#020617', border: '1px solid #1e293b', borderRadius: '6px', color: '#cbd5e1', fontSize: '11px', textAlign: 'center' }}
                                        />
                                        <span style={{ fontSize: '11px', color: '#475569' }}>/</span>
                                        <input 
                                            id="visit-bp-dia-input"
                                            type="text" 
                                            placeholder="Dia" 
                                            value={bpDia} 
                                            onChange={(e) => setBpDia(e.target.value)}
                                            style={{ width: '100%', padding: '7px', background: '#020617', border: '1px solid #1e293b', borderRadius: '6px', color: '#cbd5e1', fontSize: '11px', textAlign: 'center' }}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <span style={{ display: 'block', fontSize: '10px', color: '#64748b', fontWeight: '600', marginBottom: '4px', textAlign: 'center' }}>Heart Rate</span>
                                    <input 
                                        id="visit-heart-rate-input"
                                        type="number" 
                                        placeholder="bpm" 
                                        value={heartRate} 
                                        onChange={(e) => setHeartRate(e.target.value)}
                                        style={{ width: '100%', padding: '7px', background: '#020617', border: '1px solid #1e293b', borderRadius: '6px', color: '#cbd5e1', fontSize: '11px', textAlign: 'center' }}
                                    />
                                </div>
                                <div>
                                    <span style={{ display: 'block', fontSize: '10px', color: '#64748b', fontWeight: '600', marginBottom: '4px', textAlign: 'center' }}>Temp</span>
                                    <input 
                                        id="visit-temperature-input"
                                        type="text" 
                                        placeholder="°F" 
                                        value={temperature} 
                                        onChange={(e) => setTemperature(e.target.value)}
                                        style={{ width: '100%', padding: '7px', background: '#020617', border: '1px solid #1e293b', borderRadius: '6px', color: '#cbd5e1', fontSize: '11px', textAlign: 'center' }}
                                    />
                                </div>
                                <div>
                                    <span style={{ display: 'block', fontSize: '10px', color: '#64748b', fontWeight: '600', marginBottom: '4px', textAlign: 'center' }}>Resp Rate</span>
                                    <input 
                                        id="visit-resp-rate-input"
                                        type="number" 
                                        placeholder="rpm" 
                                        value={respRate} 
                                        onChange={(e) => setRespRate(e.target.value)}
                                        style={{ width: '100%', padding: '7px', background: '#020617', border: '1px solid #1e293b', borderRadius: '6px', color: '#cbd5e1', fontSize: '11px', textAlign: 'center' }}
                                    />
                                </div>
                            </div>
                            </div>
                        </div>

                        <div>
                            <label htmlFor="visit-exam-notes-textarea" style={{ fontSize: '12px', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Clinical notes & Examination Findings</label>
                            <textarea 
                                id="visit-exam-notes-textarea"
                                placeholder="Systemic review findings, lungs, local exam details..." 
                                value={examNotes} 
                                onChange={(e) => setExamNotes(e.target.value)}
                                style={{ width: '100%', minHeight: '60px', padding: '8px 12px', background: '#020617', border: '1px solid #1e293b', borderRadius: '8px', color: '#cbd5e1', fontSize: '12px', outline: 'none', resize: 'vertical', boxSizing: 'border-box', marginTop: '4px' }}
                            />
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%', marginTop: 'auto', paddingTop: '10px' }}>
                            <button 
                                id="save-visit-record-button"
                                type="submit" 
                                disabled={visitSavingProgress >= 0}
                                style={{ 
                                    padding: '8px 20px', borderRadius: '6px', 
                                    background: 'linear-gradient(135deg, #10b981, #059669)',
                                    border: 'none', color: 'white', fontSize: '12px', fontWeight: '600', 
                                    cursor: visitSavingProgress >= 0 ? 'not-allowed' : 'pointer', height: '35px'
                                }}
                            >
                                {visitSavingProgress >= 0 ? 'Saving...' : '✓ Save Visit Record'}
                            </button>
                        </div>

                        {visitSavingProgress >= 0 && (
                            <div style={{ marginTop: '8px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#10b981', marginBottom: '4px' }}>
                                    <span>Saving encounter record...</span>
                                    <span>{visitSavingProgress}%</span>
                                </div>
                                <div style={{ height: '3px', background: '#1e293b', borderRadius: '999px', overflow: 'hidden' }}>
                                    <div style={{ height: '100%', background: '#10b981', width: `${visitSavingProgress}%`, transition: 'width 0.1s' }} />
                                </div>
                            </div>
                        )}

                        {visitSavingSuccess && (
                            <div style={{ marginTop: '8px', padding: '10px 14px', borderRadius: '8px', background: '#064e3b40', border: '1px solid #05966940', color: '#34d399', fontSize: '12px' }}>
                                ✓ {visitSavingSuccess}
                            </div>
                        )}
                    </form>
                </div>

                {/* ── RIGHT COLUMN: UPLOAD LAB REPORT ── */}
                <div style={{
                    background: '#0f172a', border: '1px solid #1e293b',
                    borderRadius: '16px', display: 'flex', flexDirection: 'column',
                    padding: '20px', boxSizing: 'border-box'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid #1e293b', paddingBottom: '14px', marginBottom: '16px' }}>
                        <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            📁 Upload Lab Report
                        </h3>
                    </div>

                    <form onSubmit={handleLabReportSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
                        <div 
                            onDragOver={(e) => { e.preventDefault(); e.currentTarget.style.borderColor = '#3b82f6'; }}
                            onDragLeave={(e) => { e.preventDefault(); e.currentTarget.style.borderColor = '#1e293b'; }}
                            onDrop={(e) => {
                                e.preventDefault();
                                e.currentTarget.style.borderColor = '#1e293b';
                                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                                    setSelectedFile(e.dataTransfer.files[0]);
                                }
                            }}
                            onClick={() => document.getElementById('patient-doc-input')?.click()}
                            style={{
                                border: '2px dashed #1e293b',
                                borderRadius: '12px',
                                padding: '40px 20px',
                                textAlign: 'center',
                                background: '#040711',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '10px',
                                flex: 1
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.borderColor = '#3b82f6'}
                            onMouseLeave={(e) => e.currentTarget.style.borderColor = '#1e293b'}
                        >
                            <span style={{ fontSize: '32px' }}>📁</span>
                            {selectedFile ? (
                                <div style={{ width: '100%', overflow: 'hidden' }}>
                                    <p style={{ margin: 0, fontSize: '14px', color: '#60a5fa', fontWeight: '600', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                                        {selectedFile.name}
                                    </p>
                                    <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#475569' }}>
                                        {(selectedFile.size / 1024).toFixed(1)} KB · Click to replace file
                                    </p>
                                </div>
                            ) : (
                                <div>
                                    <p style={{ margin: 0, fontSize: '14px', color: '#cbd5e1', fontWeight: '500' }}>
                                        Drag & drop a patient report or <span style={{ color: '#3b82f6', textDecoration: 'underline' }}>browse</span>
                                    </p>
                                    <p style={{ margin: '6px 0 0', fontSize: '11px', color: '#475569' }}>
                                        Supports PDF and text files (auto-indexed for AI analysis)
                                    </p>
                                </div>
                            )}
                            <input 
                                id="patient-doc-input"
                                type="file"
                                accept=".pdf,.txt,.md,.json"
                                onChange={(e) => {
                                    if (e.target.files && e.target.files[0]) {
                                        setSelectedFile(e.target.files[0]);
                                    }
                                }}
                                style={{ display: 'none' }}
                            />
                        </div>

                        <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end', width: '100%', marginTop: 'auto' }}>
                            <div style={{ flex: 1 }}>
                                <label htmlFor="lab-report-date-input" style={{ fontSize: '11px', color: '#64748b', fontWeight: '600', textTransform: 'uppercase' }}>Document Date</label>
                                <input 
                                    id="lab-report-date-input"
                                    type="datetime-local" 
                                    value={reportDate} 
                                    onChange={(e) => setReportDate(e.target.value)}
                                    style={{ width: '100%', padding: '8px 10px', background: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#e2e8f0', fontSize: '12px', outline: 'none', marginTop: '4px', boxSizing: 'border-box' }}
                                />
                            </div>
                            <button 
                                id="upload-report-button"
                                type="submit" 
                                disabled={fileSavingProgress >= 0}
                                style={{ 
                                    padding: '8px 20px', borderRadius: '6px', 
                                    background: 'linear-gradient(135deg, #0ea5e9, #2563eb)',
                                    border: 'none', color: 'white', fontSize: '12px', fontWeight: '600', 
                                    cursor: fileSavingProgress >= 0 ? 'not-allowed' : 'pointer', height: '35px',
                                    minWidth: '140px'
                                }}
                            >
                                {fileSavingProgress >= 0 ? 'Uploading...' : '📤 Upload Report'}
                            </button>
                        </div>

                        {fileSavingProgress >= 0 && (
                            <div style={{ marginTop: '8px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#0ea5e9', marginBottom: '4px' }}>
                                    <span>Uploading file & parsing text...</span>
                                    <span>{fileSavingProgress}%</span>
                                </div>
                                <div style={{ height: '3px', background: '#1e293b', borderRadius: '999px', overflow: 'hidden' }}>
                                    <div style={{ height: '100%', background: '#0ea5e9', width: `${fileSavingProgress}%`, transition: 'width 0.1s' }} />
                                </div>
                            </div>
                        )}

                        {fileSavingSuccess && (
                            <div style={{ marginTop: '8px', padding: '10px 14px', borderRadius: '8px', background: '#064e3b40', border: '1px solid #05966940', color: '#34d399', fontSize: '12px' }}>
                                ✓ {fileSavingSuccess}
                            </div>
                        )}
                    </form>
                </div>
            </div>

            {/* BOTTOM-MIDDLE SECTION: CLINICAL TIMELINE (FULL WIDTH) */}
            <section style={{
                background: '#0f172a', border: '1px solid #1e293b',
                borderRadius: '16px', display: 'flex', flexDirection: 'column',
                padding: '20px', boxSizing: 'border-box'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', borderBottom: '1px solid #1e293b', paddingBottom: '14px' }}>
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '18px' }}>⏳</span> Clinical Timeline
                    </h3>
                    <span style={{ fontSize: '12px', color: '#64748b', fontWeight: '500' }}>
                        {timeline.length} {timeline.length === 1 ? 'entry' : 'entries'} · latest first
                    </span>
                </div>

                <div style={{ position: 'relative', maxHeight: '450px', minHeight: '200px', overflowY: 'auto', padding: '10px 10px 10px 20px' }}>
                    {/* The timeline center line */}
                    {timeline.length > 0 && (
                        <div style={{
                            position: 'absolute', left: '38px', top: '20px', bottom: '20px',
                            width: '2px', background: 'linear-gradient(180deg, #1e293b 0%, #334155 100%)',
                            zIndex: 1
                        }} />
                    )}

                    {loadingTimeline && timeline.length === 0 ? (
                        <div style={{ padding: '60px 0', textAlign: 'center', color: '#64748b', fontSize: '14px' }}>
                            Loading patient timeline...
                        </div>
                    ) : timeline.length === 0 ? (
                        <div style={{ padding: '60px 20px', textAlign: 'center', border: '1px dashed #1e293b', borderRadius: '14px' }}>
                            <p style={{ margin: 0, color: '#475569', fontSize: '15px', fontWeight: '600' }}>No timeline entries yet.</p>
                            <p style={{ margin: '8px 0 0', color: '#334155', fontSize: '13px', lineHeight: '1.5' }}>Upload a lab report or record a visit note above to build this patient's clinical history.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', position: 'relative', zIndex: 2 }}>
                            {timeline.map((item, idx) => {
                                const isDoc = item.timelineType === 'document';
                                const isEncounter = item.timelineType === 'clinical_record' && item.fieldType === 'encounter';
                                const icon = isDoc ? '📄' : '✍️';
                                const color = isDoc ? '#0ea5e9' : '#10b981';
                                const label = isDoc
                                    ? item.documentName
                                    : `${item.content.visitType || 'Visit'} — ${item.content.complaint ? item.content.complaint.substring(0, 50) + (item.content.complaint.length > 50 ? '...' : '') : 'No complaint recorded'}`;
                                const typeTag = isDoc ? 'Lab Report' : 'Visit Encounter';
                                const tagColor = isDoc ? '#0ea5e9' : '#10b981';

                                const dateStr = new Date(item.sortingDate).toLocaleDateString('en-US', {
                                    year: 'numeric', month: 'short', day: 'numeric',
                                });
                                const timeStr = new Date(item.sortingDate).toLocaleTimeString('en-US', {
                                    hour: '2-digit', minute: '2-digit'
                                });

                                return (
                                    <div key={item.id || idx} style={{ display: 'flex', gap: '18px', alignItems: 'flex-start' }}>
                                        {/* Icon node wrapper */}
                                        <div style={{
                                            width: '36px', height: '36px', borderRadius: '50%',
                                            background: color + '18', border: `2px solid ${color}50`,
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            fontSize: '15px', flexShrink: 0, zIndex: 3, marginTop: '4px'
                                        }}>
                                            {icon}
                                        </div>

                                        {/* Content Card */}
                                        <div style={{
                                            flex: 1, background: '#090d16', border: `1px solid ${color}25`,
                                            borderRadius: '12px', padding: '16px 18px', position: 'relative'
                                        }}>
                                            {/* Tag + date row */}
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                                                <span style={{ fontSize: '11px', fontWeight: '700', color: tagColor, background: tagColor + '18', padding: '3px 10px', borderRadius: '20px', letterSpacing: '0.04em' }}>
                                                    {typeTag}
                                                </span>
                                                <span style={{ fontSize: '12px', color: '#64748b', fontWeight: '500' }}>
                                                    {dateStr} · {timeStr}
                                                </span>
                                            </div>

                                            {/* Title */}
                                            <h4 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: '600', color: '#f1f5f9', lineHeight: '1.3' }}>
                                                {label}
                                            </h4>

                                            {/* Details */}
                                            {isDoc ? (
                                                <div style={{ fontSize: '13px' }}>
                                                    <p style={{ margin: '0 0 10px', color: '#94a3b8' }}>
                                                        <span style={{ color: '#64748b' }}>File: </span>
                                                        <a href={item.fileUrl} target="_blank" rel="noreferrer" style={{ color: '#3b82f6', textDecoration: 'underline' }}>{item.documentName}</a>
                                                        <span style={{ color: '#475569', marginLeft: '6px' }}>({item.fileType?.toUpperCase()})</span>
                                                    </p>
                                                    {item.extractedText && (
                                                        <div>
                                                            <button 
                                                                onClick={() => setShowTextPreviewId(showTextPreviewId === item.id ? null : item.id)}
                                                                style={{ background: '#1e293b', border: '1px solid #334155', padding: '5px 12px', borderRadius: '6px', color: '#cbd5e1', fontSize: '12px', cursor: 'pointer', fontWeight: '500' }}
                                                            >
                                                                {showTextPreviewId === item.id ? 'Hide Document Content' : 'View Document Content'}
                                                            </button>
                                                            {showTextPreviewId === item.id && (
                                                                <pre style={{ margin: '10px 0 0', padding: '12px 14px', background: '#020617', border: '1px solid #1e293b', borderRadius: '8px', color: '#a1a1aa', fontSize: '12px', whiteSpace: 'pre-wrap', fontFamily: 'monospace', lineHeight: '1.6', maxHeight: '300px', overflowY: 'auto' }}>
                                                                    {item.extractedText}
                                                                </pre>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                /* Encounter record */
                                                <div style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                                    {item.content.complaint && (
                                                        <div style={{ background: '#0f172a', padding: '10px 12px', borderRadius: '8px', border: '1px solid #1e293b' }}>
                                                            <span style={{ color: '#64748b', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Chief Complaint</span>
                                                            <p style={{ margin: '4px 0 0', color: '#e2e8f0', lineHeight: '1.5' }}>{item.content.complaint}</p>
                                                        </div>
                                                    )}
                                                    {(item.content.onset || item.content.duration || item.content.severity) && (
                                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                                                            {item.content.onset && (
                                                                <div style={{ background: '#0f172a', padding: '8px 10px', borderRadius: '8px', border: '1px solid #1e293b' }}>
                                                                    <span style={{ color: '#64748b', fontSize: '10px', display: 'block' }}>Onset</span>
                                                                    <span style={{ color: '#f1f5f9', fontWeight: '500' }}>{item.content.onset}</span>
                                                                </div>
                                                            )}
                                                            {item.content.duration && (
                                                                <div style={{ background: '#0f172a', padding: '8px 10px', borderRadius: '8px', border: '1px solid #1e293b' }}>
                                                                    <span style={{ color: '#64748b', fontSize: '10px', display: 'block' }}>Duration</span>
                                                                    <span style={{ color: '#f1f5f9', fontWeight: '500' }}>{item.content.duration}</span>
                                                                </div>
                                                            )}
                                                            {item.content.severity && (
                                                                <div style={{ background: '#0f172a', padding: '8px 10px', borderRadius: '8px', border: '1px solid #1e293b' }}>
                                                                    <span style={{ color: '#64748b', fontSize: '10px', display: 'block' }}>Severity</span>
                                                                    <span style={{ color: '#f1f5f9', fontWeight: '500' }}>{item.content.severity}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                    {(item.content.associatedSymptoms || item.content.modifyingFactors) && (
                                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                                                            {item.content.associatedSymptoms && (
                                                                <div style={{ background: '#0f172a', padding: '8px 10px', borderRadius: '8px', border: '1px solid #1e293b' }}>
                                                                    <span style={{ color: '#64748b', fontSize: '10px', display: 'block' }}>Associated Symptoms</span>
                                                                    <span style={{ color: '#f1f5f9', fontWeight: '500' }}>{item.content.associatedSymptoms}</span>
                                                                </div>
                                                            )}
                                                            {item.content.modifyingFactors && (
                                                                <div style={{ background: '#0f172a', padding: '8px 10px', borderRadius: '8px', border: '1px solid #1e293b' }}>
                                                                    <span style={{ color: '#64748b', fontSize: '10px', display: 'block' }}>Modifying Factors</span>
                                                                    <span style={{ color: '#f1f5f9', fontWeight: '500' }}>{item.content.modifyingFactors}</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                    {item.content.vitals && Object.values(item.content.vitals).some(v => v) && (
                                                        <div>
                                                            <span style={{ color: '#64748b', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: '6px' }}>Vitals</span>
                                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                                                {item.content.vitals.bloodPressure && (
                                                                    <div style={{ padding: '6px 12px', borderRadius: '8px', background: '#0f172a', border: '1px solid #1e293b' }}>
                                                                        <span style={{ color: '#64748b', fontSize: '11px' }}>BP </span>
                                                                        <span style={{ color: '#f1f5f9', fontWeight: '600', fontSize: '13px' }}>{item.content.vitals.bloodPressure}</span>
                                                                    </div>
                                                                )}
                                                                {item.content.vitals.heartRate && (
                                                                    <div style={{ padding: '6px 12px', borderRadius: '8px', background: '#0f172a', border: '1px solid #1e293b' }}>
                                                                        <span style={{ color: '#64748b', fontSize: '11px' }}>Pulse </span>
                                                                        <span style={{ color: '#f1f5f9', fontWeight: '600', fontSize: '13px' }}>{item.content.vitals.heartRate}</span>
                                                                    </div>
                                                                )}
                                                                {item.content.vitals.temperature && (
                                                                    <div style={{ padding: '6px 12px', borderRadius: '8px', background: '#0f172a', border: '1px solid #1e293b' }}>
                                                                        <span style={{ color: '#64748b', fontSize: '11px' }}>Temp </span>
                                                                        <span style={{ color: '#f1f5f9', fontWeight: '600', fontSize: '13px' }}>{item.content.vitals.temperature}</span>
                                                                    </div>
                                                                )}
                                                                {item.content.vitals.respiratoryRate && (
                                                                    <div style={{ padding: '6px 12px', borderRadius: '8px', background: '#0f172a', border: '1px solid #1e293b' }}>
                                                                        <span style={{ color: '#64748b', fontSize: '11px' }}>RR </span>
                                                                        <span style={{ color: '#f1f5f9', fontWeight: '600', fontSize: '13px' }}>{item.content.vitals.respiratoryRate}</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                                    {item.content.notes && (
                                                        <div style={{ background: '#0f172a', padding: '10px 12px', borderRadius: '8px', border: '1px solid #1e293b' }}>
                                                            <span style={{ color: '#64748b', fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Clinical Notes</span>
                                                            <p style={{ margin: '4px 0 0', color: '#cbd5e1', whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>{item.content.notes}</p>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>

            {/* BOTTOM SECTION: AI CLINICAL DIAGNOSIS & SYNTHESIS PANEL (FULL WIDTH) */}
            <footer style={{
                background: '#090d16', border: '1px solid #1e293b',
                borderRadius: '16px', display: 'flex', flexDirection: 'column',
                padding: '24px', gap: '20px', boxSizing: 'border-box'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', borderBottom: '1px solid #1e293b', paddingBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{
                            width: '44px', height: '44px', borderRadius: '12px',
                            background: 'linear-gradient(135deg, #1e1b4b, #312e81)',
                            border: '1px solid #3b82f630',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px'
                        }}>🧠</div>
                        <div>
                            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '700', color: '#f1f5f9', letterSpacing: '-0.01em' }}>
                                AI Clinical Diagnosis & Synthesis
                            </h3>
                            <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#64748b' }}>
                                Synthesize patient's clinical timeline to model differential diagnosis.
                            </p>
                        </div>
                    </div>

                    <button
                        id="run-diagnosis-button"
                        onClick={handleLongitudinalSynthesis}
                        disabled={synthesizing || timeline.length === 0}
                        style={{
                            padding: '10px 20px', borderRadius: '8px',
                            background: timeline.length === 0 ? '#1e293b' : 'linear-gradient(135deg, #6366f1, #4f46e5)',
                            border: 'none', color: 'white', fontSize: '13px', fontWeight: '700',
                            cursor: (synthesizing || timeline.length === 0) ? 'not-allowed' : 'pointer',
                            opacity: timeline.length === 0 ? 0.5 : 1, transition: 'all 0.15s',
                            boxShadow: '0 4px 12px rgba(99, 102, 241, 0.2)'
                        }}
                    >
                        {synthesizing ? 'Running Clinical Engine...' : 'Run AI Diagnostic Synthesis'}
                    </button>
                </div>

                {/* Synthesis Loading Frame */}
                {synthesizing && (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', padding: '20px', border: '1px dashed #334155', borderRadius: '10px' }}>
                        <span style={{ width: '24px', height: '24px', border: '3px solid #6366f1', borderTopColor: 'transparent', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.8s linear infinite' }} />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', textAlign: 'center', width: '100%' }}>
                            <p style={{ margin: 0, fontSize: '11px', color: '#818cf8', fontWeight: '600' }}>Analyzing clinical timeline history...</p>
                            <p style={{ margin: 0, fontSize: '10px', color: '#475569' }}>Synthesizing laboratory trends and visit encounter parameters</p>
                        </div>
                    </div>
                )}

                {/* Synthesis Output Display */}
                {synthesisReport && !synthesizing && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', animation: 'fadeIn 0.3s ease' }}>
                        {/* Section Divider */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{ height: '1px', flex: 1, background: 'linear-gradient(90deg, #3b82f640, transparent)' }} />
                            <span style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>Diagnostic Intelligence Output</span>
                            <div style={{ height: '1px', flex: 1, background: 'linear-gradient(90deg, transparent, #3b82f640)' }} />
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', alignItems: 'stretch' }}>
                            {/* 1. Ranked Differential */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                <div style={{ padding: '16px', background: '#0a0f1e40', border: '1px solid #1e293b60', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    <span style={{ fontSize: '11px', fontWeight: '700', color: '#6366f1', textTransform: 'uppercase', display: 'block', borderBottom: '1px solid #1e293b40', paddingBottom: '6px', letterSpacing: '0.05em' }}>AI Diagnostic Findings</span>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
                                        {synthesisReport.differential.map((d: any, i: number) => (
                                            <div key={i} style={{ padding: '12px', background: '#0f172a', border: '1px solid #1e293b', borderRadius: '8px', transition: 'all 0.15s' }}
                                                 onMouseEnter={e => { e.currentTarget.style.borderColor = '#334155'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                                                 onMouseLeave={e => { e.currentTarget.style.borderColor = '#1e293b'; e.currentTarget.style.transform = 'translateY(0)'; }}
                                            >
                                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                                    <span style={{ fontSize: '12.5px', fontWeight: '600', color: '#f1f5f9' }}>{d.diagnosis}</span>
                                                    <span style={{ fontSize: '11.5px', fontWeight: '700', color: '#34d399' }}>{d.confidence}%</span>
                                                </div>
                                                <p style={{ margin: 0, fontSize: '11.5px', color: '#94a3b8', lineHeight: '1.45' }}>{d.evidence}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Rare & Atypical Differentials */}
                                <div style={{ padding: '16px', background: '#0a0f1e40', border: '1px solid #a855f720', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    <span style={{ fontSize: '11px', fontWeight: '700', color: '#a855f7', textTransform: 'uppercase', display: 'block', borderBottom: '1px solid #a855f720', paddingBottom: '6px', letterSpacing: '0.05em' }}>Rare & Atypical Differentials</span>
                                    {(!synthesisReport.rare_differential || synthesisReport.rare_differential.length === 0) ? (
                                        <div style={{ padding: '12px', background: '#0f172a', border: '1px dashed #1e293b', borderRadius: '8px', color: '#64748b', fontSize: '12px', marginTop: '4px' }}>
                                            No rare or atypical differentials identified.
                                        </div>
                                    ) : (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
                                            {synthesisReport.rare_differential.map((d: any, i: number) => (
                                                <div key={i} style={{ padding: '12px', background: '#0f172a', border: '1px solid #a855f730', borderRadius: '8px', transition: 'all 0.15s' }}
                                                     onMouseEnter={e => { e.currentTarget.style.borderColor = '#a855f760'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                                                     onMouseLeave={e => { e.currentTarget.style.borderColor = '#a855f730'; e.currentTarget.style.transform = 'translateY(0)'; }}
                                                >
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                                        <span style={{ fontSize: '12.5px', fontWeight: '600', color: '#f1f5f9' }}>🦄 {d.diagnosis}</span>
                                                        <span style={{ fontSize: '11.5px', fontWeight: '700', color: '#c084fc' }}>{d.confidence}%</span>
                                                    </div>
                                                    <p style={{ margin: 0, fontSize: '11.5px', color: '#94a3b8', lineHeight: '1.45' }}>{d.evidence}</p>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* 2. Red Flags */}
                            <div style={{ 
                                padding: '16px', 
                                background: '#450a0a10', 
                                border: '1px solid #ef444425', 
                                borderRadius: '12px', 
                                display: 'flex', 
                                flexDirection: 'column', 
                                gap: '10px' 
                            }}>
                                <span style={{ fontSize: '11px', fontWeight: '700', color: '#ef4444', textTransform: 'uppercase', display: 'block', borderBottom: '1px solid #ef444420', paddingBottom: '6px', letterSpacing: '0.05em' }}>⚠️ Red Flags & Alerts</span>
                                <p style={{ margin: 0, fontSize: '12.5px', color: '#fca5a5', lineHeight: '1.6', whiteSpace: 'pre-line', marginTop: '4px' }}>{synthesisReport.warnings}</p>
                            </div>

                            {/* 3. Trends Mapped */}
                            <div style={{ 
                                padding: '16px', 
                                background: '#0ea5e908', 
                                border: '1px solid #0ea5e920', 
                                borderRadius: '12px', 
                                display: 'flex', 
                                flexDirection: 'column', 
                                gap: '10px' 
                            }}>
                                <span style={{ fontSize: '11px', fontWeight: '700', color: '#0ea5e9', textTransform: 'uppercase', display: 'block', borderBottom: '1px solid #0ea5e920', paddingBottom: '6px', letterSpacing: '0.05em' }}>📈 Mapped Clinical Trends</span>
                                <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '12.5px', color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: '8px', lineHeight: '1.5', marginTop: '4px' }}>
                                    {synthesisReport.trends.map((t: string, i: number) => <li key={i}>{t}</li>)}
                                </ul>
                            </div>
                        </div>

                        {/* What's Next & Treatment Pathways */}
                        <div style={{
                            padding: '22px',
                            background: '#0f172a',
                            border: '1px solid #1e293b',
                            borderRadius: '14px',
                            marginTop: '10px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '18px'
                        }}>
                            <span style={{ fontSize: '10px', fontWeight: '700', color: '#38bdf8', textTransform: 'uppercase', display: 'block', letterSpacing: '0.05em' }}>
                                What's Next & Treatment Pathways
                            </span>
                            
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
                                {/* Track 1: Immediate Next Steps */}
                                <div style={{
                                    padding: '14px',
                                    background: '#070f22',
                                    border: '1px solid #0ea5e930',
                                    borderRadius: '10px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '10px'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid #0ea5e920', paddingBottom: '6px' }}>
                                        <span style={{ fontSize: '16px' }}>⏱️</span>
                                        <span style={{ fontSize: '12px', fontWeight: '600', color: '#38bdf8' }}>Immediate Next Steps (24-48h)</span>
                                    </div>
                                    <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '11px', color: '#94a3b8', display: 'flex', flexDirection: 'column', gap: '6px', lineHeight: '1.4' }}>
                                        {synthesisReport.treatment_pathway?.immediate_next_steps?.length > 0 ? (
                                            synthesisReport.treatment_pathway.immediate_next_steps.map((item: string, idx: number) => (
                                                <li key={idx}>{item}</li>
                                            ))
                                        ) : (
                                            synthesisReport.steps.filter((s: string) => s.startsWith('Workup:')).map((item: string, idx: number) => (
                                                <li key={idx}>{item.replace(/^Workup:\s*/i, '')}</li>
                                            ))
                                        )}
                                        {(!synthesisReport.treatment_pathway?.immediate_next_steps || synthesisReport.treatment_pathway.immediate_next_steps.length === 0) && 
                                         synthesisReport.steps.filter((s: string) => s.startsWith('Workup:')).length === 0 && (
                                            <li>No immediate diagnostic workup indicated.</li>
                                        )}
                                    </ul>
                                </div>

                                {/* Track 2: Short-Term Management */}
                                <div style={{
                                    padding: '14px',
                                    background: '#041416',
                                    border: '1px solid #10b98130',
                                    borderRadius: '10px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '10px'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid #10b98120', paddingBottom: '6px' }}>
                                        <span style={{ fontSize: '16px' }}>📅</span>
                                        <span style={{ fontSize: '12px', fontWeight: '600', color: '#34d399' }}>Short-Term Management (2-4 Weeks)</span>
                                    </div>
                                    <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '11px', color: '#94a3b8', display: 'flex', flexDirection: 'column', gap: '6px', lineHeight: '1.4' }}>
                                        {synthesisReport.treatment_pathway?.short_term_management?.length > 0 ? (
                                            synthesisReport.treatment_pathway.short_term_management.map((item: string, idx: number) => (
                                                <li key={idx}>{item}</li>
                                            ))
                                        ) : (
                                            synthesisReport.steps.filter((s: string) => s.startsWith('Management:')).map((item: string, idx: number) => (
                                                <li key={idx}>{item.replace(/^Management:\s*/i, '')}</li>
                                            ))
                                        )}
                                        {(!synthesisReport.treatment_pathway?.short_term_management || synthesisReport.treatment_pathway.short_term_management.length === 0) && 
                                         synthesisReport.steps.filter((s: string) => s.startsWith('Management:')).length === 0 && (
                                            <li>Monitor and follow up regularly.</li>
                                        )}
                                    </ul>
                                </div>

                                {/* Track 3: Urgent Red Lines */}
                                <div style={{
                                    padding: '14px',
                                    background: '#1c080c',
                                    border: '1px solid #ef444430',
                                    borderRadius: '10px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '10px'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid #ef444420', paddingBottom: '6px' }}>
                                        <span style={{ fontSize: '16px' }}>🚨</span>
                                        <span style={{ fontSize: '12px', fontWeight: '600', color: '#fca5a5' }}>Urgent Red Lines (Warning Signs)</span>
                                    </div>
                                    <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '11px', color: '#fca5a5', display: 'flex', flexDirection: 'column', gap: '6px', lineHeight: '1.4' }}>
                                        {synthesisReport.treatment_pathway?.red_lines?.length > 0 ? (
                                            synthesisReport.treatment_pathway.red_lines.map((item: string, idx: number) => (
                                                <li key={idx} style={{ fontWeight: '500' }}>⚠️ {item}</li>
                                            ))
                                        ) : (
                                            <li>No specific urgent return warning signs flagged. Seek emergency care if symptoms worsen significantly.</li>
                                        )}
                                    </ul>
                                </div>
                            </div>
                        </div>

                        {/* 5. Clinical Reasoning */}
                        {synthesisReport.clinical_reasoning && (
                            <div style={{ 
                                padding: '16px', 
                                background: '#0f172a', 
                                border: '1px solid #1e293b', 
                                borderRadius: '12px',
                                marginTop: '10px'
                            }}>
                                <span style={{ fontSize: '10px', fontWeight: '700', color: '#a855f7', textTransform: 'uppercase', display: 'block', marginBottom: '8px', letterSpacing: '0.05em' }}>
                                    Clinical Reasoning & AI Rationale
                                </span>
                                <p style={{ margin: 0, fontSize: '12px', color: '#cbd5e1', lineHeight: '1.6', whiteSpace: 'pre-line' }}>
                                    {synthesisReport.clinical_reasoning}
                                </p>
                            </div>
                        )}

                        {/* Rare Clinical Reasoning */}
                        {synthesisReport.rare_clinical_reasoning && (
                            <div style={{ 
                                padding: '16px', 
                                background: '#0f172a', 
                                border: '1px solid #a855f730', 
                                borderRadius: '12px',
                                marginTop: '12px'
                            }}>
                                <span style={{ fontSize: '10px', fontWeight: '700', color: '#c084fc', textTransform: 'uppercase', display: 'block', marginBottom: '8px', letterSpacing: '0.05em' }}>
                                    Rare Disease Clinical Reasoning Rationale
                                </span>
                                <p style={{ margin: 0, fontSize: '12px', color: '#cbd5e1', lineHeight: '1.6', whiteSpace: 'pre-line' }}>
                                    {synthesisReport.rare_clinical_reasoning}
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </footer>

            {/* ── CLINICAL RECORD EDIT MODAL ── */}
            {activeSection && (
                <div style={{
                    position: 'fixed', inset: 0, zIndex: 1000,
                    background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(6px)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px',
                    animation: 'fadeIn 0.2s ease-out'
                }}>
                    <div style={{
                        width: '100%', maxWidth: '640px', maxHeight: '85vh',
                        background: '#0f172a', borderRadius: '16px',
                        border: '1px solid #1e293b', display: 'flex',
                        flexDirection: 'column', overflow: 'hidden',
                        boxShadow: '0 25px 60px rgba(0,0,0,0.5)'
                    }}>
                        {/* Header */}
                        <div style={{ padding: '20px 24px', borderBottom: '1px solid #1e293b', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{
                                    width: '36px', height: '36px', borderRadius: '10px',
                                    background: activeSection.color + '20', border: `1px solid ${activeSection.color}40`,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px',
                                    color: activeSection.color
                                }}>{activeSection.icon}</div>
                                <div>
                                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: '#f1f5f9' }}>
                                        {activeSection.label}
                                    </h3>
                                    <p style={{ margin: 0, fontSize: '12px', color: '#475569' }}>
                                        Manage patient clinical data
                                    </p>
                                </div>
                            </div>
                            <button onClick={() => setActiveSection(null)} style={{
                                width: '28px', height: '28px', borderRadius: '7px',
                                background: '#1e293b', border: '1px solid #334155',
                                color: '#94a3b8', cursor: 'pointer', fontSize: '14px',
                                display: 'flex', alignItems: 'center', justifyContent: 'center'
                            }}>✕</button>
                        </div>

                        {/* Content */}
                        <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
                            {saveError && (
                                <div style={{ padding: '10px 14px', borderRadius: '8px', background: '#450a0a', border: '1px solid #ef444430', color: '#fca5a5', fontSize: '13px', marginBottom: '16px' }}>
                                    ⚠️ {saveError}
                                </div>
                            )}
                            {renderFormFields()}
                        </div>

                        {/* Footer */}
                        <div style={{ padding: '16px 24px', borderTop: '1px solid #1e293b', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px', background: '#0a0f1e' }}>
                            <button 
                                onClick={() => setActiveSection(null)} 
                                style={{
                                    padding: '9px 18px', borderRadius: '7px',
                                    background: 'transparent', border: '1px solid #334155',
                                    color: '#cbd5e1', fontSize: '13px', cursor: 'pointer',
                                    fontWeight: '500'
                                }}
                            >Cancel</button>
                            <button 
                                onClick={handleSave} 
                                disabled={saving}
                                style={{
                                    padding: '9px 22px', borderRadius: '7px',
                                    background: saving ? '#1e3a5f' : 'linear-gradient(135deg, #3b82f6, #6366f1)',
                                    border: 'none', color: 'white', fontSize: '13px',
                                    fontWeight: '600', cursor: saving ? 'not-allowed' : 'pointer',
                                    minWidth: '100px', display: 'flex', alignItems: 'center', justifyContent: 'center'
                                }}
                            >
                                {saving ? 'Saving...' : '✓ Save Changes'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            
            <style>{`
                @keyframes spin { to { transform: rotate(360deg); } }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
            `}</style>
        </div>
    );
}