// frontend/app/dashboard/(agents)/ddx-agent/_ReuseableComponents/ClinicalIntakeForm.tsx
'use client';

import React, { useState } from 'react';

const API = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:5003';

interface Props {
    doctorId: string;
    onPatientCreated: () => void;
}

export default function ClinicalIntakeForm({ doctorId, onPatientCreated }: Props) {
    const [name, setName] = useState('');
    const [age, setAge] = useState('');
    const [sex, setSex] = useState('Male');
    const [mrn, setMrn] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        const payload = {
            doctor_id: doctorId,
            patient_data: {
                name,
                age: parseInt(age),
                sex,
                mrn_placeholder: mrn || null,
            },
        };

        try {
            const res = await fetch(`${API}/api/agents/ddx-agent/patients`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            if (res.ok) {
                setName('');
                setAge('');
                setMrn('');
                setSex('Male');
                onPatientCreated();
            } else {
                const data = await res.json();
                setError(data.detail || 'Failed to create patient.');
            }
        } catch (err) {
            setError('Could not connect to backend.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '20px', border: '1px solid #eaeaea', borderRadius: '8px', backgroundColor: '#ffffff', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
            <h3 style={{ margin: '0 0 4px 0' }}>New Patient</h3>
            <p style={{ color: '#666', fontSize: '13px', margin: '0 0 8px 0' }}>Create a new patient record.</p>

            {error && <p style={{ color: 'red', fontSize: '13px', margin: 0 }}>{error}</p>}

            <input type="text" placeholder="Patient Name" value={name} onChange={(e) => setName(e.target.value)} required style={{ padding: '10px', borderRadius: '4px', border: '1px solid #ccc', fontSize: '14px' }} />
            <input type="number" placeholder="Age" value={age} onChange={(e) => setAge(e.target.value)} required style={{ padding: '10px', borderRadius: '4px', border: '1px solid #ccc', fontSize: '14px' }} />
            <select value={sex} onChange={(e) => setSex(e.target.value)} style={{ padding: '10px', borderRadius: '4px', border: '1px solid #ccc', fontSize: '14px', backgroundColor: '#fff' }}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
            </select>
            <input type="text" placeholder="MRN (Optional)" value={mrn} onChange={(e) => setMrn(e.target.value)} style={{ padding: '10px', borderRadius: '4px', border: '1px solid #ccc', fontSize: '14px' }} />

            <button type="submit" disabled={loading} style={{ padding: '12px', background: '#0070f3', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>
                {loading ? 'Creating...' : 'Create Patient'}
            </button>
        </form>
    );
}