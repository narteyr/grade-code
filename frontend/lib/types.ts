export interface Course {
  id: string;
  name: string;
  code: string;
  semester: string;
  createdAt: string;
  _count?: {
    assignments: number;
    students: number;
  };
}

export interface Assignment {
  id: string;
  title: string;
  description: string;
  courseId: string;
  course?: Course;
  language: string;
  dueDate: string;
  totalPoints: number;
  rubric?: Rubric;
  testCases?: TestCase[];
  submissions?: Submission[];
  createdAt: string;
  _count?: {
    submissions: number;
  };
}

export interface Rubric {
  id: string;
  assignmentId: string;
  criteria: RubricItem[];
  createdAt: string;
}

export interface RubricItem {
  id: string;
  rubricId: string;
  category: string;
  description: string;
  maxPoints: number;
  weight: number;
  order: number;
}

export interface TestCase {
  id: string;
  assignmentId: string;
  name: string;
  input: string;
  expectedOutput: string;
  points: number;
  timeout: number;
  order: number;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  studentId: string;
  courseId: string;
  course?: Course;
  createdAt: string;
}

export interface Submission {
  id: string;
  studentId: string;
  student?: Student;
  assignmentId: string;
  assignment?: Assignment;
  files: SubmissionFile[];
  grade?: Grade;
  status: 'pending' | 'grading' | 'completed' | 'error';
  submittedAt: string;
  gradedAt?: string;
}

export interface SubmissionFile {
  id: string;
  submissionId: string;
  filename: string;
  content: string;
  language: string;
}

export interface Grade {
  id: string;
  submissionId: string;
  totalScore: number;
  maxScore: number;
  percentage: number;
  aiComments: string;
  aiSuggestions: string;
  testResults: TestResult[];
  rubricScores: RubricScore[];
  manualOverride: boolean;
  taComments?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TestResult {
  id: string;
  gradeId: string;
  testCaseName: string;
  passed: boolean;
  actualOutput: string;
  executionTime: number;
  error?: string;
}

export interface RubricScore {
  id: string;
  gradeId: string;
  rubricItemId: string;
  pointsEarned: number;
  maxPoints: number;
  aiReasoning: string;
  manualOverride: boolean;
}
