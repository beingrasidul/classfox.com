import { type Teacher, type Student, type Batch, type BatchEnrollment, type Message, type TestPerformance, type InsertTeacher, type InsertStudent, type InsertBatch, type InsertBatchEnrollment, type InsertMessage, type InsertTestPerformance } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Teachers
  getTeacher(id: string): Promise<Teacher | undefined>;
  createTeacher(teacher: InsertTeacher): Promise<Teacher>;
  
  // Students  
  getStudent(id: string): Promise<Student | undefined>;
  createStudent(student: InsertStudent): Promise<Student>;
  
  // Batches
  getBatch(id: string): Promise<Batch | undefined>;
  getBatchByCode(code: string): Promise<Batch | undefined>;
  createBatch(batch: InsertBatch & { teacherId: string }): Promise<Batch>;
  getBatchesByTeacher(teacherId: string): Promise<Batch[]>;
  
  // Enrollments
  createEnrollment(enrollment: InsertBatchEnrollment): Promise<BatchEnrollment>;
  getEnrollmentsByBatch(batchId: string): Promise<BatchEnrollment[]>;
  getEnrollmentsByStudent(studentId: string): Promise<BatchEnrollment[]>;
  getBatchWithStudents(batchId: string): Promise<{ batch: Batch; students: (Student & { paymentStatus: string })[] } | undefined>;
  getStudentBatches(studentId: string): Promise<{ batch: Batch; teacher: Teacher; paymentStatus: string }[]>;
  updatePaymentStatus(batchId: string, studentId: string, status: 'paid' | 'due'): Promise<void>;
  
  // Messages
  createMessage(message: InsertMessage): Promise<Message>;
  getMessagesByBatch(batchId: string): Promise<Message[]>;
  getMessagesBetweenUsers(userId1: string, userId2: string): Promise<Message[]>;
  markMessageAsRead(messageId: string): Promise<void>;
  
  // Test Performance
  createTestPerformance(performance: InsertTestPerformance): Promise<TestPerformance>;
  getStudentPerformances(studentId: string, batchId?: string): Promise<TestPerformance[]>;
  getBatchPerformances(batchId: string): Promise<TestPerformance[]>;
  
  // Utility
  isCodeUnique(code: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private teachers: Map<string, Teacher>;
  private students: Map<string, Student>;
  private batches: Map<string, Batch>;
  private enrollments: Map<string, BatchEnrollment>;
  private messages: Map<string, Message>;
  private testPerformances: Map<string, TestPerformance>;

  constructor() {
    this.teachers = new Map();
    this.students = new Map();
    this.batches = new Map();
    this.enrollments = new Map();
    this.messages = new Map();
    this.testPerformances = new Map();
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

  async getTeacher(id: string): Promise<Teacher | undefined> {
    return this.teachers.get(id);
  }

  async createTeacher(insertTeacher: InsertTeacher): Promise<Teacher> {
    const id = this.generateUniqueId('TCH');
    const teacher: Teacher = {
      ...insertTeacher,
      id,
      createdAt: new Date(),
    };
    this.teachers.set(id, teacher);
    return teacher;
  }

  async getStudent(id: string): Promise<Student | undefined> {
    return this.students.get(id);
  }

  async createStudent(insertStudent: InsertStudent): Promise<Student> {
    const id = this.generateUniqueId('STU');
    const student: Student = {
      ...insertStudent,
      id,
      createdAt: new Date(),
    };
    this.students.set(id, student);
    return student;
  }

  async getBatch(id: string): Promise<Batch | undefined> {
    return this.batches.get(id);
  }

  async getBatchByCode(code: string): Promise<Batch | undefined> {
    return Array.from(this.batches.values()).find(batch => batch.code === code);
  }

  async createBatch(batchData: InsertBatch & { teacherId: string }): Promise<Batch> {
    const id = randomUUID();
    let code: string;
    
    // Ensure unique batch code
    do {
      code = this.generateBatchCode();
    } while (await this.getBatchByCode(code));

    const batch: Batch = {
      ...batchData,
      id,
      code,
      createdAt: new Date(),
    };
    this.batches.set(id, batch);
    return batch;
  }

  async getBatchesByTeacher(teacherId: string): Promise<Batch[]> {
    return Array.from(this.batches.values()).filter(batch => batch.teacherId === teacherId);
  }

  async createEnrollment(enrollment: InsertBatchEnrollment): Promise<BatchEnrollment> {
    const id = randomUUID();
    const batchEnrollment: BatchEnrollment = {
      ...enrollment,
      id,
      paymentStatus: 'due',
      joinedAt: new Date(),
    };
    this.enrollments.set(id, batchEnrollment);
    return batchEnrollment;
  }

  async getEnrollmentsByBatch(batchId: string): Promise<BatchEnrollment[]> {
    return Array.from(this.enrollments.values()).filter(enrollment => enrollment.batchId === batchId);
  }

  async getEnrollmentsByStudent(studentId: string): Promise<BatchEnrollment[]> {
    return Array.from(this.enrollments.values()).filter(enrollment => enrollment.studentId === studentId);
  }

  async getBatchWithStudents(batchId: string): Promise<{ batch: Batch; students: (Student & { paymentStatus: string })[] } | undefined> {
    const batch = await this.getBatch(batchId);
    if (!batch) return undefined;

    const enrollments = await this.getEnrollmentsByBatch(batchId);
    const studentsWithPayment = await Promise.all(
      enrollments.map(async enrollment => {
        const student = await this.getStudent(enrollment.studentId);
        if (!student) return null;
        return { ...student, paymentStatus: enrollment.paymentStatus };
      })
    );

    return {
      batch,
      students: studentsWithPayment.filter((student): student is Student & { paymentStatus: string } => student !== null),
    };
  }

  async getStudentBatches(studentId: string): Promise<{ batch: Batch; teacher: Teacher; paymentStatus: string }[]> {
    const enrollments = await this.getEnrollmentsByStudent(studentId);
    const results = await Promise.all(
      enrollments.map(async (enrollment) => {
        const batch = await this.getBatch(enrollment.batchId);
        if (!batch) return null;
        
        const teacher = await this.getTeacher(batch.teacherId);
        if (!teacher) return null;
        
        return { batch, teacher, paymentStatus: enrollment.paymentStatus };
      })
    );

    return results.filter((result): result is { batch: Batch; teacher: Teacher; paymentStatus: string } => result !== null);
  }

  async isCodeUnique(code: string): Promise<boolean> {
    return !(await this.getBatchByCode(code));
  }

  async updatePaymentStatus(batchId: string, studentId: string, status: 'paid' | 'due'): Promise<void> {
    const enrollments = Array.from(this.enrollments.values());
    const enrollment = enrollments.find(e => e.batchId === batchId && e.studentId === studentId);
    if (enrollment) {
      enrollment.paymentStatus = status;
      this.enrollments.set(enrollment.id, enrollment);
    }
  }

  // Messages
  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const id = randomUUID();
    const message: Message = {
      ...insertMessage,
      id,
      type: insertMessage.type || 'text',
      batchId: insertMessage.batchId || null,
      isRead: 0,
      createdAt: new Date(),
    };
    this.messages.set(id, message);
    return message;
  }

  async getMessagesByBatch(batchId: string): Promise<Message[]> {
    return Array.from(this.messages.values())
      .filter(message => message.batchId === batchId)
      .sort((a, b) => (a.createdAt?.getTime() || 0) - (b.createdAt?.getTime() || 0));
  }

  async getMessagesBetweenUsers(userId1: string, userId2: string): Promise<Message[]> {
    return Array.from(this.messages.values())
      .filter(message => 
        (message.fromId === userId1 && message.toId === userId2) ||
        (message.fromId === userId2 && message.toId === userId1)
      )
      .sort((a, b) => (a.createdAt?.getTime() || 0) - (b.createdAt?.getTime() || 0));
  }

  async markMessageAsRead(messageId: string): Promise<void> {
    const message = this.messages.get(messageId);
    if (message) {
      message.isRead = 1;
      this.messages.set(messageId, message);
    }
  }

  // Test Performance
  async createTestPerformance(insertPerformance: InsertTestPerformance): Promise<TestPerformance> {
    const id = randomUUID();
    const performance: TestPerformance = {
      ...insertPerformance,
      id,
      completedAt: new Date(),
    };
    this.testPerformances.set(id, performance);
    return performance;
  }

  async getStudentPerformances(studentId: string, batchId?: string): Promise<TestPerformance[]> {
    return Array.from(this.testPerformances.values())
      .filter(perf => 
        perf.studentId === studentId && 
        (!batchId || perf.batchId === batchId)
      )
      .sort((a, b) => (b.completedAt?.getTime() || 0) - (a.completedAt?.getTime() || 0));
  }

  async getBatchPerformances(batchId: string): Promise<TestPerformance[]> {
    return Array.from(this.testPerformances.values())
      .filter(perf => perf.batchId === batchId)
      .sort((a, b) => (b.completedAt?.getTime() || 0) - (a.completedAt?.getTime() || 0));
  }
}

export const storage = new MemStorage();
