import { apiRequest } from "./queryClient";

export const api = {
  // Teachers
  createTeacher: (data: { name: string }) =>
    apiRequest("POST", "/api/teachers", data),
  
  getTeacher: (id: string) =>
    apiRequest("GET", `/api/teachers/${id}`),

  // Students
  createStudent: (data: { name: string; age: number; class: string; school: string }) =>
    apiRequest("POST", "/api/students", data),
  
  getStudent: (id: string) =>
    apiRequest("GET", `/api/students/${id}`),

  // Batches
  createBatch: (data: { name: string; subject: string; teacherId: string }) =>
    apiRequest("POST", "/api/batches", data),
  
  getTeacherBatches: (teacherId: string) =>
    apiRequest("GET", `/api/teachers/${teacherId}/batches`),
  
  getBatchStudents: (batchId: string) =>
    apiRequest("GET", `/api/batches/${batchId}/students`),

  // Enrollments
  joinBatch: (data: { batchCode: string; studentId: string }) =>
    apiRequest("POST", "/api/enrollments", data),
  
  getStudentBatches: (studentId: string) =>
    apiRequest("GET", `/api/students/${studentId}/batches`),

  // Auth
  login: (data: { userId: string }) =>
    apiRequest("POST", "/api/login", data),
};
