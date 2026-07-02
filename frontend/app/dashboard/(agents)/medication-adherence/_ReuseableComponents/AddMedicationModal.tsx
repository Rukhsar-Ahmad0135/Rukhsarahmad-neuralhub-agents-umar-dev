"use client";

import { useState } from "react";

interface AddMedicationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  userId: string;
}

function to12HourFormat(time24: string): string {
  if (!time24) return "";
  const [hoursStr, minutes] = time24.split(":");
  let hours = parseInt(hoursStr, 10);
  const period = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  if (hours === 0) hours = 12;
  const hoursPadded = hours.toString().padStart(2, "0");
  return `${hoursPadded}:${minutes} ${period}`;
}

function to24HourFormat(time12: string): string {
  if (!time12) return "";
  const match = time12.match(/^(0?[1-9]|1[0-2]):([0-5][0-9])\s?(AM|PM)$/i);
  if (!match) return "";
  let [, hoursStr, minutes, period] = match;
  let hours = parseInt(hoursStr, 10);
  period = period.toUpperCase();
  if (period === "PM" && hours !== 12) hours += 12;
  if (period === "AM" && hours === 12) hours = 0;
  return `${hours.toString().padStart(2, "0")}:${minutes}`;
}

export default function AddMedicationModal({
  isOpen,
  onClose,
  onSuccess,
  userId,
}: AddMedicationModalProps) {
  const [medicationName, setMedicationName] = useState("");
  const [dosage, setDosage] = useState("");
  const [frequencyPerDay, setFrequencyPerDay] = useState(1);
  const [scheduleTimes, setScheduleTimes] = useState<string[]>([""]);
  const [timeErrors, setTimeErrors] = useState<boolean[]>(new Array(1).fill(false));
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleFrequencyChange = (freq: number) => {
    setFrequencyPerDay(freq);
    const newTimes = [...scheduleTimes];
    if (freq > newTimes.length) {
      for (let i = newTimes.length; i < freq; i++) {
        newTimes.push("");
      }
    } else {
      newTimes.splice(freq);
    }
    setScheduleTimes(newTimes);
    setTimeErrors(new Array(newTimes.length).fill(false));
  };

  const handleTimeChange = (index: number, value: string) => {
    const newTimes = [...scheduleTimes];
    newTimes[index] = value;
    setScheduleTimes(newTimes);

    const newErrors = [...timeErrors];
    newErrors[index] = false;
    setTimeErrors(newErrors);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const newErrors = scheduleTimes.map((time) => !time);
    setTimeErrors(newErrors);

    if (newErrors.some((err) => err)) {
      setError("Please select a time for each dose.");
      return;
    }

    setIsLoading(true);

    try {
      const formattedTimes = scheduleTimes.map(to12HourFormat);

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_BASE}/agents/medication-adherence/medications`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId,
            medicationName,
            dosage,
            frequencyPerDay,
            scheduleTimes: formattedTimes,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to add medication");
      }

      onSuccess();
      onClose();
      // Reset form
      setMedicationName("");
      setDosage("");
      setFrequencyPerDay(1);
      setScheduleTimes([""]);
      setTimeErrors(new Array(1).fill(false));
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">Add Medication</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className="w-6 h-6"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">
                Medication Name
              </label>
              <input
                type="text"
                required
                value={medicationName}
                onChange={(e) => setMedicationName(e.target.value)}
                placeholder="e.g. Paracetamol"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 transition-all"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1 block">
                Dosage
              </label>
              <input
                type="text"
                required
                value={dosage}
                onChange={(e) => setDosage(e.target.value)}
                placeholder="e.g. 500mg"
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 transition-all"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">
                  Times per day
                </label>
                <select
                  value={frequencyPerDay}
                  onChange={(e) => handleFrequencyChange(parseInt(e.target.value))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 transition-all bg-white"
                >
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-3">
              {scheduleTimes.map((time, index) => (
                <div key={index}>
                  <label className="text-xs font-semibold text-gray-600 mb-1 block">
                    Dose {index + 1} time
                  </label>
                  <input
                    type="time"
                    required
                    value={time}
                    onChange={(e) => handleTimeChange(index, e.target.value)}
                    className={`w-full border ${
                      timeErrors[index] ? "border-red-500" : "border-gray-200"
                    } rounded-xl px-3 py-2 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 transition-all`}
                  />
                  {timeErrors[index] ? (
                    <p className="text-xs text-red-500 font-medium mt-1">
                      Please select a time
                    </p>
                  ) : (
                    time && (
                      <p className="text-xs text-gray-400 mt-1">
                        Will be saved as: {to12HourFormat(time)}
                      </p>
                    )
                  )}
                </div>
              ))}
            </div>

            {error && (
              <p className="text-xs text-red-500 font-medium">{error}</p>
            )}

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-gray-200 text-gray-600 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 px-4 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-xl hover:bg-emerald-700 disabled:opacity-50 transition-colors"
              >
                {isLoading ? "Adding..." : "Add Medication"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}