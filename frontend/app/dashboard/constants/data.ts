/* ─────────────────────────────────────────────────────────────────
   dashboard/constants/data.ts
   Shared static data for PatientOverview and HealthAgentsHub
───────────────────────────────────────────────────────────────── */

/* ── Patient Profile ─────────────────────────────────────────── */
export const profile = {
  name: "Alexander Mercer",
  age: 42,
  gender: "Male",
  bloodGroup: "O-Negative",
  height: "182 cm",
  weight: "80 kg",
  bmi: "24.2",
  allergies: ["Sulfonamides", "Peanuts"],
  conditions: [
    "Mild Asthma",
    "Seasonal Allergies",
    "Exercise-induced Bronchospasm",
  ],
  medications: [
    "Albuterol HFA (PRN)",
    "Loratadine 10 mg (Daily)",
  ],
  emergencyContact: "Eleanor Mercer (Wife)",
  emergencyPhone: "+1 (555) 014-9988",
  lastVisit: "May 28, 2025",
  nextAppointment: "Jul 12, 2025",
  summary:
    "Patient is a 42-year-old male with a history of mild asthma and seasonal allergies. Currently managing exercise-induced bronchospasm. Standard vitals are within normal limits. Active prescriptions include Albuterol HFA as needed. No acute complaints or secondary symptoms reported during his recent wellness check.",
};

/* ── Vitals ─────────────────────────────────────────────────── */
export interface Vital {
  label: string;
  value: string;
  unit: string;
  iconName: "activity" | "heart" | "wind" | "thermometer";
  color: string;
}

export const vitals: Vital[] = [
  { label: "Blood Pressure", value: "118/76", unit: "mmHg", iconName: "activity",    color: "text-rose-500" },
  { label: "Heart Rate",     value: "72",      unit: "bpm",  iconName: "heart",       color: "text-red-500"  },
  { label: "SpO₂",          value: "98",      unit: "%",    iconName: "wind",        color: "text-sky-500"  },
  { label: "Temperature",   value: "36.7",    unit: "°C",   iconName: "thermometer", color: "text-amber-500"},
];

/* ── Agent Catalog ───────────────────────────────────────────── */
export type AgentCategory =
  | "All"
  | "Cardiology"
  | "Pulmonology"
  | "Neurology"
  | "Oncology"
  | "Mental Health"
  | "Nutrition"
  | "Pharmacology"
  | "Diagnostics"
  | "Chronic Care"
  | "Emergency";

export interface Agent {
  id: string;
  name: string;
  description: string;
  category: AgentCategory;
  href: string;
  isNew?: boolean;
}

export const CATEGORIES: AgentCategory[] = [
  "All", "Cardiology", "Pulmonology", "Neurology", "Oncology",
  "Mental Health", "Nutrition", "Pharmacology", "Diagnostics",
  "Chronic Care", "Emergency",
];

/* Category visual metadata — icon name resolved in the component */
export const CAT_META: Record<string, { badge: string; dot: string; iconName: string }> = {
  Cardiology:      { badge: "bg-rose-50 text-rose-700 border-rose-200",     dot: "bg-rose-400",    iconName: "heart"           },
  Pulmonology:     { badge: "bg-sky-50 text-sky-700 border-sky-200",       dot: "bg-sky-400",     iconName: "wind"            },
  Neurology:       { badge: "bg-violet-50 text-violet-700 border-violet-200", dot: "bg-violet-400", iconName: "brain"           },
  Oncology:        { badge: "bg-orange-50 text-orange-700 border-orange-200", dot: "bg-orange-400", iconName: "activity"        },
  "Mental Health": { badge: "bg-pink-50 text-pink-700 border-pink-200",    dot: "bg-pink-400",    iconName: "smile"           },
  Nutrition:       { badge: "bg-lime-50 text-lime-700 border-lime-200",    dot: "bg-lime-500",    iconName: "apple"           },
  Pharmacology:    { badge: "bg-amber-50 text-amber-700 border-amber-200", dot: "bg-amber-400",   iconName: "pill"            },
  Diagnostics:     { badge: "bg-teal-50 text-teal-700 border-teal-200",   dot: "bg-teal-400",    iconName: "microscope"      },
  "Chronic Care":  { badge: "bg-indigo-50 text-indigo-700 border-indigo-200", dot: "bg-indigo-400", iconName: "activity"      },
  Emergency:       { badge: "bg-red-50 text-red-700 border-red-200",       dot: "bg-red-500",     iconName: "shield-alert"    },
};

export const AGENTS: Agent[] = [
  // Cardiology
  { id: "a01", name: "CardioScan AI",         description: "Analyzes ECG readings and detects arrhythmias",                     category: "Cardiology",   href: "/agents/cardioscan"       },
  { id: "a02", name: "HeartRisk Assessor",    description: "10-year cardiovascular risk profiling using Framingham scores",     category: "Cardiology",   href: "/agents/heartrisk"        },
  { id: "a03", name: "Lipid Panel Advisor",   description: "Interprets cholesterol panels and suggests therapeutic goals",      category: "Cardiology",   href: "/agents/lipid"            },
  { id: "a04", name: "BP Monitor Coach",      description: "Tracks blood pressure trends and medication efficacy",              category: "Cardiology",   href: "/agents/bp-coach"         },
  { id: "a05", name: "Cardiac Rehab Planner", description: "Personalized recovery programs post-cardiac events",               category: "Cardiology",   href: "/agents/cardiac-rehab"    },
  { id: "a06", name: "Valve Disease Advisor", description: "Stratifies valvular disease severity and intervention timelines",   category: "Cardiology",   href: "/agents/valve"            },
  // Pulmonology
  { id: "b01", name: "PulmoCheck",            description: "Spirometry result interpretation and COPD staging",                 category: "Pulmonology",  href: "/agents/pulmocheck",   isNew: true },
  { id: "b02", name: "Asthma Control Tracker",description: "Evaluates ACT scores and optimizes inhaler regimens",              category: "Pulmonology",  href: "/agents/asthma"           },
  { id: "b03", name: "Sleep Apnea Screener",  description: "STOP-BANG questionnaire analysis and CPAP titration advice",       category: "Pulmonology",  href: "/agents/sleep-apnea"      },
  { id: "b04", name: "Chest X-Ray Reviewer",  description: "Flags abnormalities in CXR reports using AI pattern recognition", category: "Pulmonology",  href: "/agents/cxr"              },
  { id: "b05", name: "Oxygen Therapy Planner",description: "Calculates supplemental O₂ requirements and weaning strategies",   category: "Pulmonology",  href: "/agents/o2-therapy"       },
  // Neurology
  { id: "c01", name: "NeuroMap",              description: "MRI report summarization and lesion localization",                  category: "Neurology",    href: "/agents/neuromap"         },
  { id: "c02", name: "Migraine Tracker",      description: "Identifies triggers, patterns and prophylaxis suitability",        category: "Neurology",    href: "/agents/migraine"         },
  { id: "c03", name: "Stroke Risk Calculator",description: "NIHSS-based assessment and secondary prevention planning",         category: "Neurology",    href: "/agents/stroke-risk"      },
  { id: "c04", name: "Seizure Diary Analyst", description: "Parses seizure logs and identifies anticonvulsant adjustments",    category: "Neurology",    href: "/agents/seizure"          },
  { id: "c05", name: "Cognitive Decline Monitor", description: "MMSE & MoCA trend analysis with dementia staging",            category: "Neurology",    href: "/agents/cognitive",    isNew: true },
  { id: "c06", name: "Neuropathy Evaluator",  description: "Diabetic peripheral neuropathy scoring and care planning",        category: "Neurology",    href: "/agents/neuropathy"       },
  { id: "c07", name: "Parkinson's Progression AI", description: "UPDRS monitoring and medication optimization assistance",     category: "Neurology",    href: "/agents/parkinsons"       },
  // Oncology
  { id: "d01", name: "Tumor Board Assistant", description: "Summarizes oncology reports and staging criteria",                 category: "Oncology",     href: "/agents/tumor-board"      },
  { id: "d02", name: "Chemo Side-Effect Advisor", description: "Real-time management of chemotherapy-induced toxicities",     category: "Oncology",     href: "/agents/chemo-side"       },
  { id: "d03", name: "Cancer Screening Navigator", description: "Age/risk-based screening recommendation engine",             category: "Oncology",     href: "/agents/cancer-screening" },
  { id: "d04", name: "Biomarker Interpreter", description: "Parses tumor marker trends (CEA, CA-125, PSA)",                   category: "Oncology",     href: "/agents/biomarker"        },
  // Mental Health
  { id: "e01", name: "PHQ-9 Analyzer",        description: "Depression severity scoring with treatment pathway guidance",      category: "Mental Health", href: "/agents/phq9",        isNew: true },
  { id: "e02", name: "Anxiety Coach AI",       description: "GAD-7 evaluation and CBT-based coping strategies",               category: "Mental Health", href: "/agents/anxiety-coach"    },
  { id: "e03", name: "Crisis Support Navigator", description: "Triages mental health crises and connects to resources",       category: "Mental Health", href: "/agents/crisis"           },
  { id: "e04", name: "PTSD Screener",          description: "PCL-5 scoring and trauma-informed care recommendations",         category: "Mental Health", href: "/agents/ptsd"             },
  { id: "e05", name: "Sleep Hygiene Advisor",  description: "CBT-I protocol guidance and sleep diary analysis",               category: "Mental Health", href: "/agents/sleep-hygiene"    },
  { id: "e06", name: "Substance Use Screener", description: "AUDIT-C / CAGE tool with referral pathways",                    category: "Mental Health", href: "/agents/substance-use"    },
  // Nutrition
  { id: "f01", name: "Macro Planner",          description: "Calculates personalized TDEE and macronutrient targets",         category: "Nutrition",    href: "/agents/macro-planner"    },
  { id: "f02", name: "Diabetic Diet Coach",    description: "Carb counting, glycemic index guidance and meal plans",          category: "Nutrition",    href: "/agents/diabetic-diet"    },
  { id: "f03", name: "Renal Diet Advisor",     description: "Potassium/phosphorus restriction for CKD patients",             category: "Nutrition",    href: "/agents/renal-diet"       },
  { id: "f04", name: "Allergy Meal Planner",   description: "Safe meal plans respecting documented allergies",                category: "Nutrition",    href: "/agents/allergy-diet",  isNew: true },
  { id: "f05", name: "Micronutrient Analyst",  description: "Lab-driven deficiency detection and supplementation advice",    category: "Nutrition",    href: "/agents/micronutrient"    },
  // Pharmacology
  { id: "g01", name: "Drug Interaction Checker", description: "Real-time DDI detection across active prescriptions",         category: "Pharmacology", href: "/agents/ddi-checker"      },
  { id: "g02", name: "Dose Calculator",        description: "Weight-based pediatric & renal dosing calculations",             category: "Pharmacology", href: "/agents/dose-calc"        },
  { id: "g03", name: "Polypharmacy Reviewer",  description: "Identifies Beers Criteria medications in elderly patients",     category: "Pharmacology", href: "/agents/polypharmacy"     },
  { id: "g04", name: "Antibiotic Steward",     description: "Culture-guided antibiotic selection and de-escalation",         category: "Pharmacology", href: "/agents/antibiotic"       },
  { id: "g05", name: "Formulary Advisor",      description: "Insurance formulary coverage checks and alternatives",          category: "Pharmacology", href: "/agents/formulary"        },
  { id: "g06", name: "Adherence Coach",        description: "Analyzes prescription fill patterns and adherence barriers",    category: "Pharmacology", href: "/agents/adherence"        },
  // Diagnostics
  { id: "h01", name: "Lab Trend Analyzer",     description: "Tracks longitudinal lab values and flags clinical change",       category: "Diagnostics",  href: "/agents/lab-trend"        },
  { id: "h02", name: "CBC Interpreter",        description: "Complete blood count pattern recognition and differential",      category: "Diagnostics",  href: "/agents/cbc"              },
  { id: "h03", name: "Metabolic Panel Advisor",description: "BMP/CMP interpretation with organ function assessment",         category: "Diagnostics",  href: "/agents/metabolic"        },
  { id: "h04", name: "Imaging Report Summarizer", description: "Extracts key findings from radiology reports",               category: "Diagnostics",  href: "/agents/imaging"          },
  { id: "h05", name: "Pathology Report Reader",description: "Biopsy and histopathology plain-language summaries",           category: "Diagnostics",  href: "/agents/pathology"        },
  { id: "h06", name: "Genetic Risk Profiler",  description: "BRCA, APOE, and hereditary disease risk interpretation",        category: "Diagnostics",  href: "/agents/genetics",     isNew: true },
  // Chronic Care
  { id: "i01", name: "Diabetes Manager",       description: "HbA1c trends, insulin titration, and complication screening",   category: "Chronic Care", href: "/agents/diabetes"         },
  { id: "i02", name: "Hypertension Coach",     description: "Target-based BP management and lifestyle modification",         category: "Chronic Care", href: "/agents/hypertension"     },
  { id: "i03", name: "Thyroid Advisor",        description: "TSH/T4 interpretation and levothyroxine dose adjustments",      category: "Chronic Care", href: "/agents/thyroid"          },
  { id: "i04", name: "Arthritis Care AI",      description: "DAS-28 scoring and DMARD management guidance",                  category: "Chronic Care", href: "/agents/arthritis"        },
  { id: "i05", name: "Osteoporosis Screener",  description: "FRAX scoring and bone density management planning",             category: "Chronic Care", href: "/agents/osteoporosis"     },
  { id: "i06", name: "CKD Progression Monitor",description: "eGFR trend analysis and nephrology referral triggers",         category: "Chronic Care", href: "/agents/ckd"              },
  { id: "i07", name: "Heart Failure Optimizer",description: "GDMT optimization and decompensation early warning",            category: "Chronic Care", href: "/agents/heart-failure"    },
  // Emergency
  { id: "j01", name: "Triage Classifier",      description: "ESI-based acuity scoring for rapid triage decisions",           category: "Emergency",    href: "/agents/triage"           },
  { id: "j02", name: "Sepsis Alert AI",        description: "qSOFA/SOFA-based early sepsis recognition and bundle",         category: "Emergency",    href: "/agents/sepsis",       isNew: true },
  { id: "j03", name: "Overdose Protocol Guide",description: "Toxicology-based treatment algorithms for poisoning cases",     category: "Emergency",    href: "/agents/overdose"         },
  { id: "j04", name: "Trauma Checklist AI",    description: "ATLS-aligned primary and secondary survey checklists",         category: "Emergency",    href: "/agents/trauma"           },
  { id: "j05", name: "ACS Fast Track",         description: "HEART score calculation and cath lab activation criteria",     category: "Emergency",    href: "/agents/acs"              },
  // Medication-adherence
  { id: "k01", name: "Pill Reminder AI",       description: "Automated reminders and adherence tracking for prescriptions",  category: "Pharmacology", href: "/agents/medication-adherence" }
];
