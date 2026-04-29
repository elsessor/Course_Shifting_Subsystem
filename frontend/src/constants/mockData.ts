import type { ProgramCatalogItem } from "../types";

export const programs = [
  { code: "BSIT", label: "BSIT - BS Information Technology" },
  { code: "BSCS", label: "BSCS - BS Computer Science" },
  { code: "BSIS", label: "BSIS - BS Information Systems" },
  { code: "BSCE", label: "BSCE - BS Computer Engineering" },
  { code: "BSEE", label: "BSEE - BS Electrical Engineering" },
  { code: "BSME", label: "BSME - BS Mechanical Engineering" }
];

export const programCatalog: ProgramCatalogItem[] = [
  {
    code: "BSCS",
    title: "BS Computer Science",
    fullLabel: "BSCS - BS Computer Science",
    department: "Computing",
    units: 162,
    slots: 0,
    popular: true,
    description: "Focuses on algorithms, software design, data structures, and computing theory.",
    highlights: ["Algorithms and data structures", "Software engineering", "Artificial intelligence"]
  },
  {
    code: "BSIT",
    title: "BS Information Technology",
    fullLabel: "BSIT - BS Information Technology",
    department: "Computing",
    units: 156,
    slots: 5,
    popular: true,
    description: "Builds practical skills in systems administration, development, databases, and IT operations.",
    highlights: ["Web and mobile development", "Database systems", "Network administration"]
  },
  {
    code: "BSIS",
    title: "BS Information Systems",
    fullLabel: "BSIS - BS Information Systems",
    department: "Computing",
    units: 159,
    slots: 8,
    description: "Blends business process knowledge with information systems analysis and implementation.",
    highlights: ["Business systems analysis", "Enterprise applications", "Process improvement"]
  },
  {
    code: "BSCE",
    title: "BS Computer Engineering",
    fullLabel: "BSCE - BS Computer Engineering",
    department: "Engineering",
    units: 168,
    slots: 3,
    description: "Covers embedded systems, hardware-software integration, electronics, and computing design.",
    highlights: ["Embedded systems", "Digital design", "Computer architecture"]
  },
  {
    code: "BSEE",
    title: "BS Electrical Engineering",
    fullLabel: "BSEE - BS Electrical Engineering",
    department: "Engineering",
    units: 165,
    slots: 12,
    description: "Prepares students for electrical systems design, power distribution, and control systems.",
    highlights: ["Power systems", "Control engineering", "Electrical design"]
  },
  {
    code: "BSME",
    title: "BS Mechanical Engineering",
    fullLabel: "BSME - BS Mechanical Engineering",
    department: "Engineering",
    units: 162,
    slots: 6,
    description: "Develops competency in mechanics, thermal systems, manufacturing, and machine design.",
    highlights: ["Thermodynamics", "Machine design", "Manufacturing systems"]
  }
];

export const currentStudent = {
  id: "STU-2021-08831",
  name: "Juan Dela Cruz",
  currentProgram: "BSIT"
};

export const adminUser = {
  id: "dept_head_01",
  name: "Department Head",
  role: "department_head"
};

// Get current user role - change this to "admin" to test admin portal
export const getCurrentUserRole = (): "student" | "admin" => {
  const role = localStorage.getItem("userRole") || "student";
  return role as "student" | "admin";
};
