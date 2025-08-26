import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const teachers = pgTable("teachers", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`),
});

export const students = pgTable("students", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  age: integer("age").notNull(),
  class: text("class").notNull(),
  school: text("school").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`),
});

export const batches = pgTable("batches", {
  id: varchar("id").primaryKey(),
  teacherId: varchar("teacher_id").notNull().references(() => teachers.id),
  name: text("name").notNull(),
  subject: text("subject").notNull(),
  code: varchar("code").notNull().unique(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`),
});

export const batchEnrollments = pgTable("batch_enrollments", {
  id: varchar("id").primaryKey(),
  batchId: varchar("batch_id").notNull().references(() => batches.id),
  studentId: varchar("student_id").notNull().references(() => students.id),
  joinedAt: timestamp("joined_at").default(sql`CURRENT_TIMESTAMP`),
});

export const insertTeacherSchema = createInsertSchema(teachers).omit({
  id: true,
  createdAt: true,
});

export const insertStudentSchema = createInsertSchema(students).omit({
  id: true,
  createdAt: true,
});

export const insertBatchSchema = createInsertSchema(batches).omit({
  id: true,
  teacherId: true,
  code: true,
  createdAt: true,
});

export const insertBatchEnrollmentSchema = createInsertSchema(batchEnrollments).omit({
  id: true,
  joinedAt: true,
});

export type InsertTeacher = z.infer<typeof insertTeacherSchema>;
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type InsertBatch = z.infer<typeof insertBatchSchema>;
export type InsertBatchEnrollment = z.infer<typeof insertBatchEnrollmentSchema>;

export type Teacher = typeof teachers.$inferSelect;
export type Student = typeof students.$inferSelect;
export type Batch = typeof batches.$inferSelect;
export type BatchEnrollment = typeof batchEnrollments.$inferSelect;
