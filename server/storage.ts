import { type Teacher, type Student, type Batch, type BatchEnrollment, type InsertTeacher, type InsertStudent, type InsertBatch, type InsertBatchEnrollment } from "@shared/schema";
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
  getBatchWithStudents(batchId: string): Promise<{ batch: Batch; students: Student[] } | undefined>;
  getStudentBatches(studentId: string): Promise<{ batch: Batch; teacher: Teacher }[]>;
  
  // Utility
  isCodeUnique(code: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private teachers: Map<string, Teacher>;
  private students: Map<string, Student>;
  private batches: Map<string, Batch>;
  private enrollments: Map<string, BatchEnrollment>;

  constructor() {
    this.teachers = new Map();
    this.students = new Map();
    this.batches = new Map();
    this.enrollments = new Map();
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

  async getBatchWithStudents(batchId: string): Promise<{ batch: Batch; students: Student[] } | undefined> {
    const batch = await this.getBatch(batchId);
    if (!batch) return undefined;

    const enrollments = await this.getEnrollmentsByBatch(batchId);
    const students = await Promise.all(
      enrollments.map(enrollment => this.getStudent(enrollment.studentId))
    );

    return {
      batch,
      students: students.filter((student): student is Student => student !== undefined),
    };
  }

  async getStudentBatches(studentId: string): Promise<{ batch: Batch; teacher: Teacher }[]> {
    const enrollments = await this.getEnrollmentsByStudent(studentId);
    const results = await Promise.all(
      enrollments.map(async (enrollment) => {
        const batch = await this.getBatch(enrollment.batchId);
        if (!batch) return null;
        
        const teacher = await this.getTeacher(batch.teacherId);
        if (!teacher) return null;
        
        return { batch, teacher };
      })
    );

    return results.filter((result): result is { batch: Batch; teacher: Teacher } => result !== null);
  }

  async isCodeUnique(code: string): Promise<boolean> {
    return !(await this.getBatchByCode(code));
  }
}

export const storage = new MemStorage();
