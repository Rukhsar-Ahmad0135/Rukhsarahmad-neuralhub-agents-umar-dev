"use client";

import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Activity } from 'lucide-react';
import { useUser } from '@clerk/nextjs';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:5003";

interface PainLog {
  date: string;
  fullDate: string;
  painScore: number;
  location: string;
  notes: string;
}

export default function TrendsChart() {
  const { user } = useUser();
  const userId = user?.id;

  const [groupedData, setGroupedData] = useState<{ [location: string]: PainLog[] }>({});
  const [loading, setLoading] = useState(true);
  const [connectionError, setConnectionError] = useState(false);

  useEffect(() => {
    const fetchTrends = async () => {
      if (!userId) return;
      setConnectionError(false);
      try {
        const response = await fetch(`${API_BASE}/api/trends/${userId}/pain-history?days=14`);
        if (response.ok) {
          const result = await response.json();

          const groups: { [key: string]: PainLog[] } = {};
          result.data.forEach((log: PainLog) => {
            const loc = log.location || "General";
            if (!groups[loc]) groups[loc] = [];
            groups[loc].push(log);
          });

          setGroupedData(groups);
        } else {
          setConnectionError(true);
        }
      } catch (e) {
        setConnectionError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchTrends();
  }, [userId]);

  if (loading) {
    return (
      <div className="p-6 bg-white rounded-xl shadow-sm border border-gray-100 flex justify-center text-gray-500">
        Loading trends...
      </div>
    );
  }

  if (connectionError || Object.keys(groupedData).length === 0) {
    return (
      <div className="p-6 bg-white rounded-xl shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2 mb-4">
          <Activity className="w-5 h-5 text-emerald-600" /> Pain Trends
        </h3>
        <p className="text-gray-500 text-sm">No pain data logged yet or backend is offline.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {Object.entries(groupedData).map(([location, logs]) => (
        <div key={location} className="p-6 bg-white rounded-xl shadow-sm border border-gray-100">
          <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2 mb-6 capitalize">
            <Activity className="w-5 h-5 text-emerald-600" />
            {location} Pain Trend
          </h3>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={logs} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                <YAxis domain={[0, 10]} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dx={-10} />
                <Tooltip
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  labelStyle={{ fontWeight: 'bold', color: '#334155' }}
                />
                <Line
                  type="monotone"
                  dataKey="painScore"
                  name="Pain Level (0-10)"
                  stroke="#10b981"
                  strokeWidth={3}
                  dot={{ r: 4, strokeWidth: 2, fill: '#fff' }}
                  activeDot={{ r: 6, fill: '#10b981', stroke: '#fff' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      ))}
    </div>
  );
}