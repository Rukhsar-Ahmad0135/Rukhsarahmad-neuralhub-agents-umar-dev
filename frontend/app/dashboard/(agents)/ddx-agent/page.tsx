// frontend/app/dashboard/(agents)/ddx-agent/page.tsx
'use client';

import React, { useEffect, useState, useRef, Suspense } from 'react';
import { useUser, UserButton } from '@clerk/nextjs';
import { useSearchParams } from 'next/navigation';
import NewPatientModal from './_ReuseableComponents/NewPatientModal';
import PatientCard from './_ReuseableComponents/PatientCard';

const API = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:5003';

export type ClinicalRecord = {
  id: string;
  patientId: string;
  addedByDoctorId: string;
  fieldType: string;
  content: any;
  encounterDate: string;
  createdAt: string;
};

export type UploadedDocument = {
  id: string;
  patientId: string;
  documentName: string;
  fileUrl: string;
  fileType: string;
  extractedText?: string;
  reportDate: string;
  createdAt: string;
};

export type Patient = {
  id: string;
  doctorId: string;
  name: string;
  age: number;
  sex: string;
  mrnPlaceholder?: string;
  createdAt: string;
  clinicalRecords?: ClinicalRecord[];
  uploadedDocuments?: UploadedDocument[];
};

const formatAssistantMessage = (content: string) => {
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  
  let inList = false;
  let listItems: React.ReactNode[] = [];
  
  let inTable = false;
  let tableHeaders: string[] = [];
  let tableRows: string[][] = [];

  const parseInlineStyles = (text: string) => {
    const parts = text.split(/\*\*([^*]+)\*\*/g);
    return parts.map((part, i) => {
      if (i % 2 === 1) {
        return <strong key={i} style={{ color: '#f1f5f9', fontWeight: '600' }}>{part}</strong>;
      }
      return part;
    });
  };

  const flushList = (key: number) => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={`list-${key}`} style={{ margin: '8px 0', paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '4px', listStyleType: 'disc' }}>
          {listItems}
        </ul>
      );
      listItems = [];
    }
    inList = false;
  };

  const flushTable = (key: number) => {
    if (tableRows.length > 0 || tableHeaders.length > 0) {
      elements.push(
        <div key={`table-wrapper-${key}`} style={{ overflowX: 'auto', margin: '12px 0', borderRadius: '8px', border: '1px solid #334155' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', textAlign: 'left' }}>
            {tableHeaders.length > 0 && (
              <thead>
                <tr style={{ background: '#1e293b', borderBottom: '1px solid #334155' }}>
                  {tableHeaders.map((h, i) => (
                    <th key={i} style={{ padding: '8px 10px', color: '#e2e8f0', fontWeight: '600' }}>{h}</th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {tableRows.map((row, rowIndex) => (
                <tr key={rowIndex} style={{ borderBottom: rowIndex === tableRows.length - 1 ? 'none' : '1px solid #1e293b33', background: rowIndex % 2 === 1 ? '#0f172a20' : 'transparent' }}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} style={{ padding: '8px 10px', color: '#cbd5e1' }}>
                      {parseInlineStyles(cell.trim())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      tableHeaders = [];
      tableRows = [];
    }
    inTable = false;
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();

    // 1. Table Detection
    if (trimmed.startsWith('|')) {
      if (inList) flushList(index);
      inTable = true;
      const cells = line.split('|').map(c => c.trim()).filter((_, i, arr) => i > 0 && i < arr.length - 1);
      const isSeparator = cells.every(c => c.startsWith('-') || c === '');
      if (isSeparator) {
        return;
      }
      if (tableHeaders.length === 0 && tableRows.length === 0) {
        tableHeaders = cells;
      } else {
        tableRows.push(cells);
      }
      return;
    } else {
      if (inTable) flushTable(index);
    }

    // 2. Header Detection
    if (trimmed.startsWith('### ')) {
      if (inList) flushList(index);
      elements.push(
        <h4 key={index} style={{ margin: '14px 0 6px', fontSize: '13px', fontWeight: '600', color: '#38bdf8' }}>
          {parseInlineStyles(trimmed.slice(4))}
        </h4>
      );
      return;
    }
    if (trimmed.startsWith('## ')) {
      if (inList) flushList(index);
      elements.push(
        <h3 key={index} style={{ margin: '16px 0 8px', fontSize: '14px', fontWeight: '600', color: '#38bdf8', borderBottom: '1px solid #1e293b', paddingBottom: '4px' }}>
          {parseInlineStyles(trimmed.slice(3))}
        </h3>
      );
      return;
    }
    if (trimmed.startsWith('# ')) {
      if (inList) flushList(index);
      elements.push(
        <h2 key={index} style={{ margin: '18px 0 10px', fontSize: '16px', fontWeight: '700', color: '#f1f5f9' }}>
          {parseInlineStyles(trimmed.slice(2))}
        </h2>
      );
      return;
    }

    // 3. List Item Detection
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      inList = true;
      listItems.push(
        <li key={index} style={{ fontSize: '12px', color: '#cbd5e1', lineHeight: '1.4' }}>
          {parseInlineStyles(trimmed.slice(2))}
        </li>
      );
      return;
    } else {
      if (inList && trimmed !== '') {
        if (trimmed === '') {
          flushList(index);
        }
      }
    }

    // 4. Blank / Empty Line
    if (trimmed === '') {
      if (inList) flushList(index);
      elements.push(<div key={index} style={{ height: '8px' }} />);
      return;
    }

    // 5. Normal Paragraph
    if (inList) {
      listItems.push(
        <li key={index} style={{ fontSize: '12px', color: '#cbd5e1', lineHeight: '1.4', listStyleType: 'none' }}>
          {parseInlineStyles(trimmed)}
        </li>
      );
    } else {
      elements.push(
        <p key={index} style={{ margin: '4px 0', fontSize: '12.5px', color: '#cbd5e1', lineHeight: '1.5' }}>
          {parseInlineStyles(trimmed)}
        </p>
      );
    }
  });

  if (inList) flushList(lines.length);
  if (inTable) flushTable(lines.length);

  return elements;
};

// Component that uses search params - must be wrapped in Suspense
function DDxAgentContent() {
  const { user, isLoaded } = useUser();
  const activeUser = user || {
    id: 'test_doctor_clerk_id',
    fullName: 'Dr. Developer',
    primaryEmailAddress: { emailAddress: 'developer@hospital.com' }
  };
  const activeIsLoaded = true;

  const [doctorDbId, setDoctorDbId] = useState<string | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [syncing, setSyncing] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [chatHistory, setChatHistory] = useState<{role: 'user' | 'assistant', content: string}[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const searchParams = useSearchParams();
  const initialQueryProcessed = useRef(false);
  const [hoveredPatientId, setHoveredPatientId] = useState<string | null>(null);

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || !doctorDbId || chatLoading) return;
    
    const userMessage = { role: 'user' as const, content: text };
    const updatedHistory = [...chatHistory, userMessage];
    
    // Save to local state
    setChatHistory(updatedHistory);
    setChatInput('');
    setChatLoading(true);

    try {
      const res = await fetch(`${API}/api/agents/ddx-agent/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          patient_id: selectedPatient ? selectedPatient.id : null,
          doctor_id: doctorDbId,
          history: chatHistory
        })
      });
      const payload = await res.json();
      if (payload.status === 'success' && payload.data?.reply) {
        const assistantMessage = { role: 'assistant' as const, content: payload.data.reply };
        setChatHistory([...updatedHistory, assistantMessage]);
      } else {
        const errorMessage = { role: 'assistant' as const, content: payload.detail || 'Failed to get clinical reasoning response.' };
        setChatHistory([...updatedHistory, errorMessage]);
      }
    } catch (err: any) {
      console.error('Chat failed:', err);
      const errorMessage = { role: 'assistant' as const, content: err.message || 'Network connection failed.' };
      setChatHistory([...updatedHistory, errorMessage]);
    } finally {
      setChatLoading(false);
    }
  };

  const syncDoctor = async () => {
    if (!activeUser) return;
    try {
      const res = await fetch(`${API}/api/agents/ddx-agent/doctor/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clerk_user_id: activeUser.id,
          name: activeUser.fullName || activeUser.primaryEmailAddress?.emailAddress || 'Doctor',
          email: activeUser.primaryEmailAddress?.emailAddress || '',
        }),
      });
      const payload = await res.json();
      if (payload.status === 'success') setDoctorDbId(payload.data.id);
    } catch (err) {
      console.error('Doctor sync failed:', err);
    } finally {
      setSyncing(false);
    }
  };

  const fetchPatients = async (dbId: string) => {
    try {
      const res = await fetch(`${API}/api/agents/ddx-agent/patients/${dbId}`);
      const payload = await res.json();
      if (payload.status === 'success') setPatients(payload.data);
    } catch (err) {
      console.error('Failed to fetch patients:', err);
    }
  };

  const fetchPatientDetails = async (patientId: string, dbId: string) => {
    try {
      const res = await fetch(`${API}/api/agents/ddx-agent/patient/${patientId}/${dbId}`);
      const payload = await res.json();
      if (payload.status === 'success') {
        setSelectedPatient(payload.data);
      }
    } catch (err) {
      console.error('Failed to fetch patient details:', err);
    }
  };

  useEffect(() => {
    if (activeIsLoaded && activeUser) syncDoctor();
  }, [activeIsLoaded, activeUser]);

  useEffect(() => {
    if (doctorDbId) fetchPatients(doctorDbId);
  }, [doctorDbId]);

  useEffect(() => {
    if (!doctorDbId) return;
    const query = searchParams.get("query");
    if (query && !initialQueryProcessed.current) {
      initialQueryProcessed.current = true;
      setChatOpen(true);
      handleSendMessage(query);
    }
  }, [doctorDbId, searchParams]);

  const handlePatientCreated = () => {
    setModalOpen(false);
    if (doctorDbId) fetchPatients(doctorDbId);
  };

  const filteredPatients = patients.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.mrnPlaceholder || '').toLowerCase().includes(search.toLowerCase())
  );

  const doctorName = activeUser?.fullName || activeUser?.primaryEmailAddress?.emailAddress || 'Doctor';
  const initials = doctorName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);

  if (!activeIsLoaded || syncing) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100vh', background: '#0a0f1e', flexDirection: 'column', gap: '24px'
      }}>
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {/* Outer spinner */}
          <div className="animate-spin" style={{
            position: 'absolute',
            width: '68px', height: '68px',
            borderRadius: '50%',
            border: '2px solid transparent',
            borderTopColor: '#3b82f6',
            borderRightColor: '#6366f1'
          }} />
          {/* Inner badge */}
          <div style={{
            width: '52px', height: '52px', borderRadius: '14px',
            background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '20px', fontWeight: '800', color: 'white',
            boxShadow: '0 8px 32px rgba(99,102,241,0.3)'
          }}>Rx</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: '#f1f5f9', fontSize: '14px', fontWeight: '600', margin: '0 0 6px', letterSpacing: '-0.01em' }}>
            Initializing Clinical Workspace
          </p>
          <p style={{ color: '#64748b', fontSize: '12px', margin: 0 }}>
            Connecting to clinical decision support services...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex', height: '100vh', width: '100%', background: '#0a0f1e',
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      overflow: 'hidden', color: '#e2e8f0'
    }}>
      {/* ── Sidebar ── */}
      <aside style={{
        width: '260px', minWidth: '260px',
        background: '#0f172a',
        borderRight: '1px solid #1e293b',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden'
      }}>

        {/* Logo + Brand */}
        <div 
          onClick={() => setSelectedPatient(null)}
          style={{ 
            padding: '20px 20px 16px', 
            borderBottom: '1px solid #1e293b',
            cursor: 'pointer',
            transition: 'opacity 0.2s'
          }}
          onMouseEnter={e => e.currentTarget.style.opacity = '0.85'}
          onMouseLeave={e => e.currentTarget.style.opacity = '1'}
          title="Return to Dashboard Overview"
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
            <div style={{
              width: '36px', height: '36px', borderRadius: '10px',
              background: 'linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '14px', fontWeight: '700', color: 'white', flexShrink: 0
            }}>Rx</div>
            <div>
              <p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: '#f1f5f9', letterSpacing: '-0.01em' }}>
                Diagnosis Assistant
              </p>
              <p style={{ margin: 0, fontSize: '11px', color: '#475569' }}>
                AI Clinical Reasoning
              </p>
            </div>
          </div>
        </div>

        {/* Doctor Info */}
        <div style={{ padding: '14px 20px', borderBottom: '1px solid #1e293b' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '34px', height: '34px', borderRadius: '50%',
              background: 'linear-gradient(135deg, #0ea5e9, #6366f1)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '13px', fontWeight: '600', color: 'white', flexShrink: 0
            }}>{initials}</div>
            <div style={{ minWidth: 0 }}>
              <p style={{ margin: 0, fontSize: '13px', fontWeight: '500', color: '#f1f5f9', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                Dr. {doctorName}
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}>
                <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#22c55e' }} />
                <span style={{ fontSize: '11px', color: '#475569' }}>Active session</span>
              </div>
            </div>
          </div>
        </div>

        {/* New Patient Button */}
        <div style={{ padding: '14px 16px', borderBottom: '1px solid #1e293b' }}>
          <button
            onClick={() => setModalOpen(true)}
            style={{
              width: '100%', padding: '9px 16px',
              background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
              border: 'none', borderRadius: '8px',
              color: 'white', fontSize: '13px', fontWeight: '600',
              cursor: 'pointer', display: 'flex', alignItems: 'center',
              justifyContent: 'center', gap: '6px', letterSpacing: '0.01em'
            }}
          >
            <span style={{ fontSize: '16px', lineHeight: 1 }}>+</span>
            New Patient
          </button>
        </div>

        {/* Search */}
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #1e293b' }}>
          <div style={{ position: 'relative' }}>
            <span style={{
              position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)',
              color: '#475569', fontSize: '14px', pointerEvents: 'none'
            }}>🔍</span>
            <input
              type="text"
              placeholder="Search patients..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%', padding: '8px 10px 8px 30px',
                background: '#1e293b', border: '1px solid #334155',
                borderRadius: '7px', color: '#e2e8f0', fontSize: '13px',
                outline: 'none', boxSizing: 'border-box'
              }}
            />
          </div>
        </div>

        {/* Patients List */}
        <div style={{ padding: '10px 16px 6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '11px', fontWeight: '600', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
            Patients
          </span>
          <span style={{
            fontSize: '11px', fontWeight: '600', color: '#3b82f6',
            background: '#1e3a5f', padding: '1px 8px', borderRadius: '999px'
          }}>{patients.length}</span>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '4px 8px 16px' }}>
          {filteredPatients.length === 0 ? (
            <div style={{ padding: '24px 12px', textAlign: 'center' }}>
              <p style={{ fontSize: '13px', color: '#475569', margin: 0 }}>
                {patients.length === 0 ? 'No patients yet.' : 'No results found.'}
              </p>
              {patients.length === 0 && (
                <p style={{ fontSize: '12px', color: '#334155', margin: '4px 0 0' }}>
                  Click "+ New Patient" to begin.
                </p>
              )}
            </div>
          ) : (
            filteredPatients.map((patient) => {
              const isSelected = selectedPatient?.id === patient.id;
              const pInitials = patient.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
              const colors = ['#3b82f6', '#6366f1', '#8b5cf6', '#0ea5e9', '#10b981'];
              const color = colors[patient.name.charCodeAt(0) % colors.length];
              return (
                <button
                  key={patient.id}
                  onClick={() => {
                    setSelectedPatient(patient);
                    if (doctorDbId) fetchPatientDetails(patient.id, doctorDbId);
                  }}
                  onMouseEnter={() => setHoveredPatientId(patient.id)}
                  onMouseLeave={() => setHoveredPatientId(null)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    width: '100%',
                    padding: '8px 12px',
                    margin: '4px 0',
                    background: isSelected 
                      ? '#1e293b' 
                      : hoveredPatientId === patient.id 
                        ? '#1e293b60' 
                        : 'transparent',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
                    boxSizing: 'border-box',
                    outline: 'none'
                  }}
                >
                  <div style={{
                    width: '32px', height: '32px', borderRadius: '8px',
                    background: color + '22', border: `1px solid ${color}44`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '12px', fontWeight: '600', color: color, flexShrink: 0
                  }}>{pInitials}</div>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: '13px', fontWeight: '500', color: isSelected ? '#93c5fd' : '#e2e8f0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {patient.name}
                    </p>
                    <p style={{ margin: 0, fontSize: '11px', color: '#475569', marginTop: '1px' }}>
                      {patient.sex} · {patient.age} yrs
                      {patient.mrnPlaceholder && ` · ${patient.mrnPlaceholder}`}
                    </p>
                  </div>
                  {isSelected && (
                    <div style={{ marginLeft: 'auto', width: '4px', height: '24px', borderRadius: '2px', background: '#3b82f6', flexShrink: 0 }} />
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Sidebar Footer */}
        <div style={{
          padding: '12px 16px', borderTop: '1px solid #1e293b',
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <span style={{ fontSize: '11px', color: '#475569' }}>Secure Clinical Connection</span>
        </div>
      </aside>

      {/* ── Main Content ── */}
      <main style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column' }}>

        {/* Top Bar */}
        <div style={{
          padding: '0 28px', height: '60px', minHeight: '60px',
          borderBottom: '1px solid #1e293b', background: '#0f172a',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between'
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
              <span 
                onClick={() => setSelectedPatient(null)} 
                style={{ fontSize: '12px', color: '#475569', cursor: selectedPatient ? 'pointer' : 'default' }}
                onMouseEnter={e => { if (selectedPatient) e.currentTarget.style.color = '#3b82f6'; }}
                onMouseLeave={e => { if (selectedPatient) e.currentTarget.style.color = '#475569'; }}
                title={selectedPatient ? "Return to dashboard" : undefined}
              >
                Dashboard
              </span>
              <span style={{ fontSize: '12px', color: '#334155' }}>/</span>
              <span 
                onClick={() => setSelectedPatient(null)} 
                style={{ fontSize: '12px', color: selectedPatient ? '#93c5fd' : '#94a3b8', fontWeight: '500', cursor: selectedPatient ? 'pointer' : 'default' }}
                onMouseEnter={e => { if (selectedPatient) e.currentTarget.style.color = '#3b82f6'; }}
                onMouseLeave={e => { if (selectedPatient) e.currentTarget.style.color = selectedPatient ? '#93c5fd' : '#94a3b8'; }}
                title={selectedPatient ? "Return to dashboard" : undefined}
              >
                Overview
              </span>
              {selectedPatient && (
                <>
                  <span style={{ fontSize: '12px', color: '#334155' }}>/</span>
                  <span style={{ fontSize: '12px', color: '#94a3b8', fontWeight: '500' }}>
                    {selectedPatient.name}
                  </span>
                </>
              )}
            </div>
            <h1 style={{ margin: 0, fontSize: '16px', fontWeight: '700', color: '#f1f5f9', letterSpacing: '-0.01em' }}>
              {selectedPatient ? `Patient Workspace` : 'Diagnosis Assistant'}
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center' }} title="Doctor Account Settings">
              <UserButton />
            </div>
          </div>
        </div>        {/* Content */}
        <div style={{ flex: 1, overflow: 'auto', padding: '16px' }}>
          {selectedPatient ? (
            <PatientCard 
              patient={selectedPatient} 
              onRefresh={() => {
                if (doctorDbId && selectedPatient) {
                  fetchPatientDetails(selectedPatient.id, doctorDbId);
                  fetchPatients(doctorDbId);
                }
              }}
              onDeleteSuccess={() => {
                setSelectedPatient(null);
                if (doctorDbId) fetchPatients(doctorDbId);
              }}
            />
          ) : (
            // Empty State
            <div style={{
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              height: '100%', gap: '28px', textAlign: 'center',
              animation: 'fadeIn 0.4s ease-out'
            }}>
              <div style={{
                width: '80px', height: '80px', borderRadius: '22px',
                background: 'linear-gradient(135deg, #1e3a5f, #312e81)',
                border: '1px solid #3b82f620',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '34px',
                boxShadow: '0 8px 32px rgba(99,102,241,0.15)'
              }}>🩺</div>
              <div>
                <h2 style={{ margin: '0 0 10px', fontSize: '22px', fontWeight: '700', color: '#f1f5f9', letterSpacing: '-0.01em' }}>
                  Clinical Diagnosis Workspace
                </h2>
                <p style={{ margin: 0, fontSize: '14px', color: '#64748b', maxWidth: '420px', lineHeight: '1.7' }}>
                  Select a patient from the sidebar to open their workspace, or register a new patient to begin the diagnostic workflow.
                </p>
              </div>

              {/* Stat Cards */}
              <div style={{ display: 'flex', gap: '16px', marginTop: '4px' }}>
                {[
                  { label: 'Registered Patients', value: patients.length, icon: '👥', color: '#3b82f6' },
                  { label: 'Diagnosis Assistant', value: 'Active', icon: '🧠', color: '#10b981' },
                  { label: 'Platform Status', value: 'Ready', icon: '⚡', color: '#f59e0b' },
                ].map((stat) => (
                  <div key={stat.label} style={{
                    padding: '20px 28px', borderRadius: '14px',
                    background: '#0f172a', border: '1px solid #1e293b',
                    textAlign: 'center', minWidth: '130px',
                    transition: 'all 0.2s',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = '#334155'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = '#1e293b'; e.currentTarget.style.transform = 'translateY(0)'; }}
                  >
                    <div style={{ fontSize: '24px', marginBottom: '8px' }}>{stat.icon}</div>
                    <div style={{ fontSize: '22px', fontWeight: '700', color: stat.color }}>{stat.value}</div>
                    <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px', fontWeight: '500' }}>{stat.label}</div>
                  </div>
                ))}
              </div>

              <button
                onClick={() => setModalOpen(true)}
                style={{
                  padding: '12px 28px', borderRadius: '10px',
                  background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
                  border: 'none', color: 'white', fontSize: '14px',
                  fontWeight: '600', cursor: 'pointer', marginTop: '4px',
                  boxShadow: '0 4px 16px rgba(99,102,241,0.25)',
                  display: 'flex', alignItems: 'center', gap: '8px'
                }}
              >
                <span style={{ fontSize: '18px', lineHeight: 1 }}>+</span>
                Register New Patient
              </button>

              {/* Getting Started Guidance */}
              <div style={{
                marginTop: '8px', padding: '16px 24px', borderRadius: '12px',
                background: '#0f172a80', border: '1px solid #1e293b',
                maxWidth: '480px', textAlign: 'left'
              }}>
                <p style={{ margin: '0 0 10px', fontSize: '12px', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Getting Started
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {[
                    { step: '1', text: 'Register a patient with name, age, and sex' },
                    { step: '2', text: 'Add clinical records — history, medications, allergies, vitals' },
                    { step: '3', text: 'Record visit notes and upload lab reports' },
                    { step: '4', text: 'Run Diagnosis Assistant for synthesis and recommendations' },
                  ].map(item => (
                    <div key={item.step} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '22px', height: '22px', borderRadius: '6px',
                        background: '#1e3a5f', color: '#60a5fa',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '11px', fontWeight: '700', flexShrink: 0
                      }}>{item.step}</div>
                      <span style={{ fontSize: '13px', color: '#94a3b8' }}>{item.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

       {/* ── Floating Chat Popup Window ── */}
      {chatOpen && (
        <div style={{
          position: 'fixed',
          bottom: '92px',
          right: '24px',
          width: '380px',
          height: '600px',
          maxHeight: 'calc(100vh - 120px)',
          background: '#0f172a',
          border: '1px solid #1e293b',
          borderRadius: '16px',
          boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          zIndex: 9999,
          animation: 'scaleIn 0.15s ease-out'
        }}>
          {/* Header */}
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #1e293b', background: '#090d16', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#f1f5f9', letterSpacing: '-0.01em' }}>
                Diagnosis Assistant
              </p>
            </div>
            <button
              onClick={() => setChatOpen(false)}
              style={{
                background: 'transparent', border: 'none', color: '#64748b',
                cursor: 'pointer', fontSize: '18px', padding: '4px',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
              title="Close Assistant"
            >
              ✕
            </button>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {chatHistory.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', justifyContent: 'center', height: '100%', padding: '10px' }}>
                <div style={{ textAlign: 'center', color: '#475569' }}>
                  <span style={{ fontSize: '28px', display: 'block', marginBottom: '8px' }}>💬</span>
                  <p style={{ margin: 0, fontSize: '13px', color: '#64748b', lineHeight: '1.5' }}>
                    {selectedPatient 
                      ? `Ask questions about ${selectedPatient.name}'s medical history, vitals, allergies, or recent visits.`
                      : "Diagnosis Assistant. Ask about clinical guidelines, drug interactions, or search your patient database."
                    }
                  </p>
                </div>

                {/* Suggestions */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
                  <p style={{ margin: 0, fontSize: '11px', fontWeight: '600', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Quick Actions
                  </p>
                  {(selectedPatient 
                    ? [
                        "Summarize this patient's recent clinical timeline and chief complaints",
                        "Check for active medications, allergies, and potential drug interactions",
                        "Are there any pending workup recommendations for this patient?"
                      ]
                    : [
                        "How many patients do I have registered and what are their demographics?",
                        "Are there any patients with active allergies?",
                        "Explain clinical guidelines for managing Type 2 Diabetes."
                      ]
                  ).map((s, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(s)}
                      style={{
                        padding: '9px 12px', textAlign: 'left',
                        background: '#1e293b', border: '1px solid #334155',
                        borderRadius: '8px', color: '#cbd5e1', fontSize: '11.5px',
                        cursor: 'pointer', transition: 'all 0.15s', lineHeight: '1.4'
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              chatHistory.map((msg, idx) => {
                const isUser = msg.role === 'user';
                return (
                  <div key={idx} style={{
                    display: 'flex',
                    justifyContent: isUser ? 'flex-end' : 'flex-start',
                    width: '100%'
                  }}>
                    <div style={{
                      maxWidth: '85%',
                      padding: '10px 14px',
                      borderRadius: '12px',
                      background: isUser ? '#1e3a5f40' : '#1e293b',
                      border: isUser ? '1px solid #3b82f640' : '1px solid #334155',
                      color: isUser ? '#93c5fd' : '#e2e8f0',
                      fontSize: '12.5px',
                      lineHeight: '1.5',
                      whiteSpace: isUser ? 'pre-line' : undefined
                    }}>
                      {isUser ? msg.content : formatAssistantMessage(msg.content)}
                    </div>
                  </div>
                );
              })
            )}

            {/* Thinking Loader */}
            {chatLoading && (
              <div style={{ display: 'flex', justifyContent: 'flex-start', width: '100%' }}>
                <div style={{
                  padding: '10px 14px',
                  borderRadius: '12px',
                  background: '#1e293b',
                  border: '1px solid #334155',
                  color: '#64748b',
                  fontSize: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <div style={{
                    width: '6px', height: '6px', borderRadius: '50%',
                    background: '#38bdf8'
                  }} />
                  AI reasoning engine is processing...
                </div>
              </div>
            )}
            
            {/* Scroll Ref Anchor */}
            <div ref={(el) => { if (el) el.scrollIntoView({ behavior: 'smooth' }); }} />
          </div>

          {/* Chat Input form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(chatInput);
            }}
            style={{ padding: '16px', borderTop: '1px solid #1e293b', display: 'flex', gap: '8px' }}
          >
            <input
              type="text"
              placeholder={selectedPatient ? `Ask about ${selectedPatient.name}...` : "Ask clinical question..."}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              disabled={chatLoading}
              style={{
                flex: 1, padding: '9px 12px',
                background: '#1e293b', border: '1px solid #334155',
                borderRadius: '8px', color: '#e2e8f0', fontSize: '13px',
                outline: 'none'
              }}
            />
            <button
              type="submit"
              disabled={!chatInput.trim() || chatLoading}
              style={{
                padding: '9px 16px',
                background: chatInput.trim() && !chatLoading ? 'linear-gradient(135deg, #3b82f6, #6366f1)' : '#1e293b',
                color: chatInput.trim() && !chatLoading ? 'white' : '#475569',
                border: 'none', borderRadius: '8px',
                fontSize: '13px', fontWeight: '600',
                cursor: chatInput.trim() && !chatLoading ? 'pointer' : 'default',
                transition: 'all 0.15s'
              }}
            >
              Send
            </button>
          </form>
        </div>
      )}

      {/* ── Floating Chat Bubble Toggle Button ── */}
      <button
        onClick={() => setChatOpen(!chatOpen)}
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
          border: 'none',
          boxShadow: '0 8px 32px rgba(99,102,241,0.4)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '24px',
          zIndex: 9999,
          transition: 'transform 0.2s ease, background 0.2s ease',
        }}
        onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.05)'}
        onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
        title="Diagnosis Assistant"
      >
        {chatOpen ? '✕' : '💬'}
      </button>

      {/* Modal */}
      {doctorDbId && (
        <NewPatientModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          doctorId={doctorDbId}
          onPatientCreated={handlePatientCreated}
        />
      )}
    </div>
  );
}

// Main component with Suspense boundary
export default function DDxAgentDashboard() {
  return (
    <Suspense fallback={
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100vh', background: '#0a0f1e', flexDirection: 'column', gap: '24px'
      }}>
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="animate-spin" style={{
            position: 'absolute',
            width: '68px', height: '68px',
            borderRadius: '50%',
            border: '2px solid transparent',
            borderTopColor: '#3b82f6',
            borderRightColor: '#6366f1'
          }} />
          <div style={{
            width: '52px', height: '52px', borderRadius: '14px',
            background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '20px', fontWeight: '800', color: 'white',
            boxShadow: '0 8px 32px rgba(99,102,241,0.3)'
          }}>Rx</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: '#f1f5f9', fontSize: '14px', fontWeight: '600', margin: '0 0 6px', letterSpacing: '-0.01em' }}>
            Loading Clinical Workspace
          </p>
          <p style={{ color: '#64748b', fontSize: '12px', margin: 0 }}>
            Preparing dashboard...
          </p>
        </div>
      </div>
    }>
      <DDxAgentContent />
    </Suspense>
  );
}