import type { Candidate, Kind } from "../../lib/matching";

/** Made-up students for the landing page's team builder. Not real members. */
export const SAMPLE_STUDENTS: Candidate[] = [
  { name: "Aditi Rao", year: "3rd year", department: "Computer Science", level: "intermediate", skills: ["React", "TypeScript", "Python", "Figma"] },
  { name: "Karthik Iyer", year: "4th year", department: "Electrical", level: "advanced", skills: ["C++", "Python", "Machine learning", "Data analysis"] },
  { name: "Meera Nair", year: "2nd year", department: "Design", level: "beginner", skills: ["Figma", "React", "Flutter"] },
  { name: "Rohan Das", year: "3rd year", department: "Computer Science", level: "intermediate", skills: ["Django", "PostgreSQL", "Docker", "Git"] },
  { name: "Sana Sheikh", year: "4th year", department: "Mathematics", level: "advanced", skills: ["Python", "Data analysis", "Machine learning"] },
  { name: "Vikram Pillai", year: "2nd year", department: "Mechanical", level: "beginner", skills: ["C++", "Git", "Python"] },
  { name: "Ishita Menon", year: "3rd year", department: "Economics", level: "intermediate", skills: ["Data analysis", "Figma", "Python"] },
  { name: "Arjun Reddy", year: "4th year", department: "Computer Science", level: "advanced", skills: ["TypeScript", "React", "Docker", "PostgreSQL"] },
  { name: "Nikhil Bose", year: "1st year", department: "Computer Science", level: "beginner", skills: ["Python", "Git", "Flutter"] },
  { name: "Priya Varma", year: "3rd year", department: "Biotechnology", level: "intermediate", skills: ["Python", "Machine learning", "Git"] },
  { name: "Farhan Ali", year: "2nd year", department: "Electronics", level: "intermediate", skills: ["Flutter", "Django", "Git", "Docker"] },
  { name: "Lakshmi S", year: "4th year", department: "Information Technology", level: "advanced", skills: ["Django", "Python", "PostgreSQL", "TypeScript"] },
];

export const SKILL_CHOICES = [
  "Python", "TypeScript", "React", "Django", "Flutter", "Figma",
  "Machine learning", "Data analysis", "PostgreSQL", "Docker", "Git", "C++",
];

export const DEFAULT_SKILLS: Record<Kind, string[]> = {
  hackathon: ["React", "Python", "Figma"],
  research: ["Python", "Machine learning", "Data analysis"],
  startup: ["Flutter", "Figma", "PostgreSQL"],
  open_source: ["Python", "Git", "Docker"],
};
