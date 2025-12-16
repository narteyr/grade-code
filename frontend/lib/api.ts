import { Assignment, Course, Student, Submission } from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

// Generic fetch wrapper
async function fetchAPI<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${API_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `HTTP error! status: ${response.status}`);
  }

  return response.json();
}

// Courses API
export const coursesAPI = {
  getAll: () => fetchAPI<Course[]>('/courses'),

  getById: (id: string) => fetchAPI<Course>(`/courses/${id}`),

  create: (data: { name: string; code: string; semester: string }) =>
    fetchAPI<Course>('/courses', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Partial<Course>) =>
    fetchAPI<Course>(`/courses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    fetchAPI<{ message: string }>(`/courses/${id}`, {
      method: 'DELETE',
    }),
};

// Assignments API
export const assignmentsAPI = {
  getAll: () => fetchAPI<Assignment[]>('/assignments'),

  getById: (id: string) => fetchAPI<Assignment>(`/assignments/${id}`),

  create: (data: {
    title: string;
    description: string;
    courseId: string;
    language: string;
    dueDate: string;
    totalPoints: number;
    rubric?: {
      criteria: Array<{
        category: string;
        description: string;
        maxPoints: number;
        weight?: number;
      }>;
    };
    testCases?: Array<{
      name: string;
      input: string;
      expectedOutput: string;
      points: number;
      timeout?: number;
    }>;
  }) =>
    fetchAPI<Assignment>('/assignments', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Partial<Assignment>) =>
    fetchAPI<Assignment>(`/assignments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    fetchAPI<{ message: string }>(`/assignments/${id}`, {
      method: 'DELETE',
    }),
};

// Students API
export const studentsAPI = {
  getAll: () => fetchAPI<Student[]>('/students'),

  getByCourse: (courseId: string) => fetchAPI<Student[]>(`/students/course/${courseId}`),

  getById: (id: string) => fetchAPI<Student>(`/students/${id}`),

  create: (data: { name: string; email: string; studentId: string; courseId: string }) =>
    fetchAPI<Student>('/students', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  bulkCreate: (students: Array<{ name: string; email: string; studentId: string; courseId: string }>) =>
    fetchAPI<{ message: string; count: number }>('/students/bulk', {
      method: 'POST',
      body: JSON.stringify({ students }),
    }),

  update: (id: string, data: Partial<Student>) =>
    fetchAPI<Student>(`/students/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    fetchAPI<{ message: string }>(`/students/${id}`, {
      method: 'DELETE',
    }),
};

// Submissions API
export const submissionsAPI = {
  getAll: () => fetchAPI<Submission[]>('/submissions'),

  getByAssignment: (assignmentId: string) => fetchAPI<Submission[]>(`/submissions/assignment/${assignmentId}`),

  getById: (id: string) => fetchAPI<Submission>(`/submissions/${id}`),

  upload: async (studentId: string, assignmentId: string, files: File[]) => {
    const formData = new FormData();
    formData.append('studentId', studentId);
    formData.append('assignmentId', assignmentId);

    files.forEach((file) => {
      formData.append('files', file);
    });

    const response = await fetch(`${API_URL}/submissions/upload`, {
      method: 'POST',
      body: formData,
      // Don't set Content-Type header - let browser set it with boundary
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(error.error || `HTTP error! status: ${response.status}`);
    }

    return response.json();
  },

  delete: (id: string) =>
    fetchAPI<{ message: string }>(`/submissions/${id}`, {
      method: 'DELETE',
    }),
};

// Grading API
export const gradingAPI = {
  autoGrade: (submissionId: string) =>
    fetchAPI<{
      success: boolean;
      message: string;
      grade: any;
    }>(`/grading/auto/${submissionId}`, {
      method: 'POST',
    }),

  saveManualGrade: (
    submissionId: string,
    data: {
      rubricScores: Record<string, number>;
      taComments: string;
    }
  ) =>
    fetchAPI<{
      success: boolean;
      message: string;
      grade: any;
    }>(`/grading/manual/${submissionId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
