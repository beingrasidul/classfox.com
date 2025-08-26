import { QueryClient } from "@tanstack/react-query";
import { mockStorage } from "./mockStorage";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: async ({ queryKey }) => {
        const path = queryKey[0] as string;
        
        // Handle different API endpoints with mock data
        if (path.startsWith('/api/teachers') && path.includes('/batches')) {
          const teacherId = queryKey[1] as string;
          return await mockStorage.getTeacherBatches(teacherId);
        }
        
        if (path.startsWith('/api/students') && path.includes('/batches')) {
          const studentId = queryKey[1] as string;
          return await mockStorage.getStudentBatches(studentId);
        }
        
        if (path.startsWith('/api/batches') && path.includes('/students')) {
          const batchId = queryKey[1] as string;
          return await mockStorage.getBatchWithStudents(batchId);
        }
        
        return [];
      },
      staleTime: 5 * 60 * 1000, // 5 minutes
      retry: false,
    },
  },
});

export async function apiRequest(
  method: string,
  endpoint: string,
  data?: any
): Promise<{ json: () => Promise<any> }> {
  
  // Mock API responses for GitHub Pages
  if (method === 'POST' && endpoint === '/api/teachers') {
    const teacher = await mockStorage.createTeacher(data);
    return { json: async () => teacher };
  }
  
  if (method === 'POST' && endpoint === '/api/students') {
    const student = await mockStorage.createStudent(data);
    return { json: async () => student };
  }
  
  if (method === 'POST' && endpoint === '/api/batches') {
    const batch = await mockStorage.createBatch(data);
    return { json: async () => batch };
  }
  
  if (method === 'POST' && endpoint === '/api/enrollments') {
    const result = await mockStorage.createEnrollment(data);
    return { json: async () => result };
  }
  
  if (method === 'POST' && endpoint === '/api/login') {
    const result = await mockStorage.login(data.userId);
    if (!result) {
      throw new Error('Invalid user ID');
    }
    return { json: async () => result };
  }
  
  if (method === 'PATCH' && endpoint.includes('/payment')) {
    const pathParts = endpoint.split('/');
    const batchId = pathParts[3];
    const studentId = pathParts[4];
    await mockStorage.updatePaymentStatus(batchId, studentId, data.status);
    return { json: async () => ({ message: 'Payment status updated' }) };
  }
  
  if (method === 'POST' && endpoint === '/api/messages') {
    const message = await mockStorage.createMessage(data);
    return { json: async () => message };
  }
  
  throw new Error(`Unhandled API call: ${method} ${endpoint}`);
}