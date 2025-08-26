// Mock storage for GitHub Pages deployment (no backend)
import { randomUUID } from 'crypto';

interface Teacher {
  id: string;
  name: string;
  createdAt?: Date;
}

interface Student {
  id: string;
  name: string;
  age: number;
  class: string;
  school: string;
  createdAt?: Date;
}

interface Batch {
  id: string;
  teacherId: string;
  name: string;
  subject: string;
  code: string;
  createdAt?: Date;
  studentCount?: number;
}

interface BatchEnrollment {
  id: string;
  batchId: string;
  studentId: string;
  paymentStatus: 'paid' | 'due';
  joinedAt?: Date;
}

interface Message {
  id: string;
  fromId: string;
  toId: string;
  batchId?: string;
  content: string;
  type: string;
  isRead: number;
  createdAt?: Date;
}

class MockStorage {
  private teachers: Map<string, Teacher> = new Map();
  private students: Map<string, Student> = new Map();
  private batches: Map<string, Batch> = new Map();
  private enrollments: Map<string, BatchEnrollment> = new Map();
  private messages: Map<string, Message> = new Map();

  constructor() {
    // Load from localStorage if available
    this.loadFromLocalStorage();
  }

  private saveToLocalStorage() {
    localStorage.setItem('classfox_teachers', JSON.stringify(Array.from(this.teachers.entries())));
    localStorage.setItem('classfox_students', JSON.stringify(Array.from(this.students.entries())));
    localStorage.setItem('classfox_batches', JSON.stringify(Array.from(this.batches.entries())));
    localStorage.setItem('classfox_enrollments', JSON.stringify(Array.from(this.enrollments.entries())));
    localStorage.setItem('classfox_messages', JSON.stringify(Array.from(this.messages.entries())));
  }

  private loadFromLocalStorage() {
    try {
      const teachers = localStorage.getItem('classfox_teachers');
      if (teachers) this.teachers = new Map(JSON.parse(teachers));
      
      const students = localStorage.getItem('classfox_students');
      if (students) this.students = new Map(JSON.parse(students));
      
      const batches = localStorage.getItem('classfox_batches');
      if (batches) this.batches = new Map(JSON.parse(batches));
      
      const enrollments = localStorage.getItem('classfox_enrollments');
      if (enrollments) this.enrollments = new Map(JSON.parse(enrollments));
      
      const messages = localStorage.getItem('classfox_messages');
      if (messages) this.messages = new Map(JSON.parse(messages));
    } catch (error) {
      console.warn('Failed to load data from localStorage:', error);
    }
  }

  private generateUniqueId(prefix: string): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `${prefix}-${result}`;
  }

  private generateBatchCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  // Teachers
  async createTeacher(data: { name: string }): Promise<Teacher> {
    const id = this.generateUniqueId('TCH');
    const teacher: Teacher = {
      ...data,
      id,
      createdAt: new Date(),
    };
    this.teachers.set(id, teacher);
    this.saveToLocalStorage();
    return teacher;
  }

  async getTeacher(id: string): Promise<Teacher | null> {
    return this.teachers.get(id) || null;
  }

  // Students
  async createStudent(data: { name: string; age: number; class: string; school: string }): Promise<Student> {
    const id = this.generateUniqueId('STU');
    const student: Student = {
      ...data,
      id,
      createdAt: new Date(),
    };
    this.students.set(id, student);
    this.saveToLocalStorage();
    return student;
  }

  async getStudent(id: string): Promise<Student | null> {
    return this.students.get(id) || null;
  }

  // Batches
  async createBatch(data: { name: string; subject: string; teacherId: string }): Promise<Batch> {
    const id = crypto.randomUUID();
    let code: string;
    
    do {
      code = this.generateBatchCode();
    } while (this.getBatchByCode(code));

    const batch: Batch = {
      ...data,
      id,
      code,
      createdAt: new Date(),
    };
    this.batches.set(id, batch);
    this.saveToLocalStorage();
    return batch;
  }

  getBatchByCode(code: string): Batch | null {
    return Array.from(this.batches.values()).find(batch => batch.code === code) || null;
  }

  async getTeacherBatches(teacherId: string): Promise<Batch[]> {
    const batches = Array.from(this.batches.values()).filter(batch => batch.teacherId === teacherId);
    return batches.map(batch => ({
      ...batch,
      studentCount: Array.from(this.enrollments.values()).filter(e => e.batchId === batch.id).length
    }));
  }

  // Enrollments
  async createEnrollment(data: { batchCode: string; studentId: string }): Promise<{ enrollment: BatchEnrollment; batch: Batch }> {
    const batch = this.getBatchByCode(data.batchCode);
    if (!batch) {
      throw new Error('Invalid batch code');
    }

    // Check if already enrolled
    const existingEnrollment = Array.from(this.enrollments.values())
      .find(e => e.batchId === batch.id && e.studentId === data.studentId);
    
    if (existingEnrollment) {
      throw new Error('Already enrolled in this batch');
    }

    const id = crypto.randomUUID();
    const enrollment: BatchEnrollment = {
      id,
      batchId: batch.id,
      studentId: data.studentId,
      paymentStatus: 'due',
      joinedAt: new Date(),
    };
    
    this.enrollments.set(id, enrollment);
    this.saveToLocalStorage();
    return { enrollment, batch };
  }

  async getStudentBatches(studentId: string): Promise<Array<{ batch: Batch; teacher: Teacher; paymentStatus: string }>> {
    const enrollments = Array.from(this.enrollments.values())
      .filter(e => e.studentId === studentId);
    
    const results = [];
    for (const enrollment of enrollments) {
      const batch = this.batches.get(enrollment.batchId);
      const teacher = batch ? this.teachers.get(batch.teacherId) : null;
      
      if (batch && teacher) {
        results.push({
          batch,
          teacher,
          paymentStatus: enrollment.paymentStatus
        });
      }
    }
    
    return results;
  }

  async getBatchWithStudents(batchId: string): Promise<{ batch: Batch; students: Array<Student & { paymentStatus: string }> } | null> {
    const batch = this.batches.get(batchId);
    if (!batch) return null;

    const enrollments = Array.from(this.enrollments.values())
      .filter(e => e.batchId === batchId);
    
    const students = [];
    for (const enrollment of enrollments) {
      const student = this.students.get(enrollment.studentId);
      if (student) {
        students.push({
          ...student,
          paymentStatus: enrollment.paymentStatus
        });
      }
    }

    return { batch, students };
  }

  async updatePaymentStatus(batchId: string, studentId: string, status: 'paid' | 'due'): Promise<void> {
    const enrollment = Array.from(this.enrollments.values())
      .find(e => e.batchId === batchId && e.studentId === studentId);
    
    if (enrollment) {
      enrollment.paymentStatus = status;
      this.enrollments.set(enrollment.id, enrollment);
      this.saveToLocalStorage();
    }
  }

  // Messages
  async createMessage(data: { fromId: string; toId: string; batchId?: string; content: string; type?: string }): Promise<Message> {
    const id = crypto.randomUUID();
    const message: Message = {
      ...data,
      id,
      type: data.type || 'text',
      isRead: 0,
      createdAt: new Date(),
    };
    this.messages.set(id, message);
    this.saveToLocalStorage();
    return message;
  }

  // Login
  async login(userId: string): Promise<{ user: Teacher | Student; type: 'teacher' | 'student' } | null> {
    if (userId.startsWith('TCH-')) {
      const teacher = this.teachers.get(userId);
      if (teacher) {
        return { user: teacher, type: 'teacher' };
      }
    }

    if (userId.startsWith('STU-')) {
      const student = this.students.get(userId);
      if (student) {
        return { user: student, type: 'student' };
      }
    }

    return null;
  }
}

export const mockStorage = new MockStorage();