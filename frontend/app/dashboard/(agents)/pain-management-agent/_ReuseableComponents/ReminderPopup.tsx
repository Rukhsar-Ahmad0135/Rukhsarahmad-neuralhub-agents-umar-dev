"use client";

import React, { useState, useEffect } from 'react';
import { Bell, X } from 'lucide-react';

interface NotificationData {
  id: string;
  medicationId: string;
  scheduledTime: string;
}

export default function ReminderPopup() {
  // CRITICAL: Ensure this matches your Clerk user ID!
  const userId = "user_3FVCvejBaNxsTxzCCbItNWYcVcV";
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  useEffect(() => {


const fetchNotifications = async () => {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE || "http://localhost:5003"}/api/medications/${userId}/notifications`);
    if (res.ok) {
      const data = await res.json();
      const activeNotifications = data.filter((n: NotificationData) => !dismissedIds.has(n.id));
      setNotifications(activeNotifications);
    }
    // If endpoint doesn't exist yet, fail silently — no crash
  } catch (e) {
    // Silent fail — reminder endpoint not built yet
  }
};


    // 1. Fetch immediately when the component loads
    fetchNotifications();

    // 2. Poll the backend every 5 seconds (much faster response time)
    const interval = setInterval(fetchNotifications, 30000);
    
    
    return () => clearInterval(interval);
  }, [dismissedIds, userId]);

  const dismissNotification = (id: string) => {
    setDismissedIds(prev => new Set(prev).add(id));
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  if (notifications.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3 shadow-2xl">
      {notifications.map((notif) => (
        <div 
          key={notif.id} 
          className="bg-white border-l-4 border-emerald-500 shadow-[0_8px_30px_rgb(0,0,0,0.12)] rounded-r-xl p-4 w-80 flex items-start justify-between transform transition-all duration-300 translate-x-0"
        >
          <div className="flex gap-3">
            <div className="bg-emerald-100 p-2 rounded-full h-fit flex-shrink-0 mt-0.5">
              <Bell className="w-5 h-5 text-emerald-600 fill-emerald-600/20" />
            </div>
            <div>
              <h4 className="font-semibold text-slate-800 text-sm">Medication Reminder</h4>
              <p className="text-slate-600 text-sm mt-1 leading-relaxed">
                It is time to take your <strong className="text-slate-800 font-semibold">{notif.medicationId}</strong>.
              </p>
            </div>
          </div>
          <button 
            onClick={() => dismissNotification(notif.id)} 
            className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-1 rounded-md transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}