/**
 * Shared public directory data for care departments and partner centers.
 *
 * Department names come from `DEPARTMENTS` in `src/lib/doctors.ts` so the
 * `/clinics` directory, the home page grid, and the specialist search stay in
 * sync. Every supported department must have an entry below.
 */

import {
  ActivityIcon,
  BabyIcon,
  BoneIcon,
  BrainCircuitIcon,
  BrainIcon,
  EyeIcon,
  HeartHandshakeIcon,
  HeartPulseIcon,
  ScanIcon,
  SparklesIcon,
  StethoscopeIcon,
  WindIcon,
  type LucideIcon,
} from "lucide-react";

import { DEPARTMENTS, type Department } from "@/lib/doctors";

export type DepartmentDetails = {
  description: string;
  icon: LucideIcon;
  iconClassName: string;
};

export type DepartmentSummary = DepartmentDetails & {
  name: Department;
};

/** Departments highlighted in the home page grid, in display order. */
export const HOME_DEPARTMENT_NAMES: readonly Department[] = [
  "Cardiology",
  "Neurology",
  "Pediatrics",
  "Dermatology",
  "Orthopedics",
  "General Medicine",
];

export const DEPARTMENT_DETAILS: Record<Department, DepartmentDetails> = {
  Cardiology: {
    description:
      "Heart rhythm, blood pressure, and preventive cardiac care from experienced cardiologists.",
    icon: HeartPulseIcon,
    iconClassName:
      "bg-rose-500/10 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300",
  },
  Dermatology: {
    description:
      "Evidence-based care for acne, eczema, psoriasis, skin infections, and hair loss.",
    icon: SparklesIcon,
    iconClassName:
      "bg-amber-500/10 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
  },
  Endocrinology: {
    description:
      "Hormone, thyroid, diabetes, and metabolic care with long-term monitoring and medication review.",
    icon: ActivityIcon,
    iconClassName:
      "bg-fuchsia-500/10 text-fuchsia-700 dark:bg-fuchsia-400/10 dark:text-fuchsia-300",
  },
  Gastroenterology: {
    description:
      "Evaluation and follow-up for digestive complaints, acid reflux, liver concerns, and bowel health.",
    icon: ScanIcon,
    iconClassName:
      "bg-lime-500/10 text-lime-700 dark:bg-lime-400/10 dark:text-lime-300",
  },
  "General Medicine": {
    description:
      "Everyday illness, chronic condition management, and routine health checkups.",
    icon: StethoscopeIcon,
    iconClassName:
      "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  },
  Neurology: {
    description:
      "Evaluation and follow-up for migraine, epilepsy, stroke recovery, and nerve disorders.",
    icon: BrainIcon,
    iconClassName:
      "bg-violet-500/10 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300",
  },
  "Obstetrics & Gynecology": {
    description:
      "Women's health, prenatal and postnatal checkups, menstrual concerns, and reproductive care.",
    icon: HeartHandshakeIcon,
    iconClassName:
      "bg-pink-500/10 text-pink-700 dark:bg-pink-400/10 dark:text-pink-300",
  },
  Ophthalmology: {
    description:
      "Eye examinations, vision changes, cataract and glaucoma referral, and everyday eye care.",
    icon: EyeIcon,
    iconClassName:
      "bg-cyan-500/10 text-cyan-700 dark:bg-cyan-400/10 dark:text-cyan-300",
  },
  Orthopedics: {
    description:
      "Bone, joint, and spine care, including sports injuries, arthritis, and fracture recovery.",
    icon: BoneIcon,
    iconClassName:
      "bg-orange-500/10 text-orange-700 dark:bg-orange-400/10 dark:text-orange-300",
  },
  Pediatrics: {
    description:
      "Newborn, child, and adolescent health, growth checks, and vaccination schedules.",
    icon: BabyIcon,
    iconClassName:
      "bg-sky-500/10 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300",
  },
  Psychiatry: {
    description:
      "Support for anxiety, low mood, sleep problems, stress, and ongoing mental health follow-up.",
    icon: BrainCircuitIcon,
    iconClassName:
      "bg-indigo-500/10 text-indigo-700 dark:bg-indigo-400/10 dark:text-indigo-300",
  },
  Pulmonology: {
    description:
      "Care for asthma, persistent cough, breathlessness, allergies, and chronic respiratory conditions.",
    icon: WindIcon,
    iconClassName:
      "bg-blue-500/10 text-blue-700 dark:bg-blue-400/10 dark:text-blue-300",
  },
};

/** All supported care departments in the order returned by the API. */
export const CARE_DEPARTMENTS: DepartmentSummary[] = DEPARTMENTS.map(
  (name) => ({
    name,
    ...DEPARTMENT_DETAILS[name],
  }),
);

export type PartnerCenter = {
  name: string;
  city: string;
  established: string;
  focusAreas: string[];
  description: string;
  badge: string;
};

export const PARTNER_CENTERS: PartnerCenter[] = [
  {
    name: "Lakeshore Medical Center",
    city: "Dhaka",
    established: "Est. 2009",
    focusAreas: ["Cardiology", "Internal Medicine", "Diagnostics"],
    description:
      "A multidisciplinary center with outpatient clinics, imaging, and a 24/7 emergency department.",
    badge: "24/7 emergency",
  },
  {
    name: "Meghna Heart & Vascular Centre",
    city: "Dhaka",
    established: "Est. 2014",
    focusAreas: ["Cardiology", "Cardiac Surgery", "Rehabilitation"],
    description:
      "Dedicated cardiovascular care with preventive clinics, diagnostic testing, and recovery programs.",
    badge: "Cardiac care",
  },
  {
    name: "Chattogram Care Hospital",
    city: "Chattogram",
    established: "Est. 2011",
    focusAreas: ["General Medicine", "Orthopedics", "Emergency"],
    description:
      "A regional hospital serving the port city with inpatient wards, surgical suites, and fracture care.",
    badge: "Regional hospital",
  },
  {
    name: "Sylhet Green Health Centre",
    city: "Sylhet",
    established: "Est. 2017",
    focusAreas: ["Pediatrics", "Dermatology", "Family Medicine"],
    description:
      "A community-focused clinic with child health checks, skin care, and preventive family consultations.",
    badge: "Family clinic",
  },
  {
    name: "Rajshahi Family Care Clinic",
    city: "Rajshahi",
    established: "Est. 2013",
    focusAreas: ["General Medicine", "Women's Health", "Preventive Care"],
    description:
      "Neighborhood clinics offering routine checkups, chronic condition follow-up, and maternal health support.",
    badge: "Preventive care",
  },
  {
    name: "Khulna Crescent Diagnostics & Polyclinic",
    city: "Khulna",
    established: "Est. 2016",
    focusAreas: ["Neurology", "Endocrinology", "Laboratory"],
    description:
      "An outpatient polyclinic pairing specialist consultations with same-day pathology and diagnostic reporting.",
    badge: "Diagnostics",
  },
];
