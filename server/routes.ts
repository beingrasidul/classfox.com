import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertTeacherSchema, insertStudentSchema, insertBatchSchema, insertMessageSchema, insertTestPerformanceSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  const clients = new Map<WebSocket, { userId: string; userType: 'teacher' | 'student' }>();

  wss.on('connection', (ws) => {
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        if (message.type === 'auth') {
          clients.set(ws, { userId: message.userId, userType: message.userType });
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
    });
  });

  function broadcastToTeacher(teacherId: string, message: any) {
    clients.forEach((clientInfo, ws) => {
      if (clientInfo.userType === 'teacher' && clientInfo.userId === teacherId && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(message));
      }
    });
  }

  function broadcastToStudent(studentId: string, message: any) {
    clients.forEach((clientInfo, ws) => {
      if (clientInfo.userType === 'student' && clientInfo.userId === studentId && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(message));
      }
    });
  }

  // Teacher routes
  app.post("/api/teachers", async (req, res) => {
    try {
      const teacherData = insertTeacherSchema.parse(req.body);
      const teacher = await storage.createTeacher(teacherData);
      res.json(teacher);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid teacher data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create teacher" });
    }
  });

  app.get("/api/teachers/:id", async (req, res) => {
    try {
      const teacher = await storage.getTeacher(req.params.id);
      if (!teacher) {
        return res.status(404).json({ message: "Teacher not found" });
      }
      res.json(teacher);
    } catch (error) {
      res.status(500).json({ message: "Failed to get teacher" });
    }
  });

  // Student routes
  app.post("/api/students", async (req, res) => {
    try {
      const studentData = insertStudentSchema.parse(req.body);
      const student = await storage.createStudent(studentData);
      res.json(student);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid student data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create student" });
    }
  });

  app.get("/api/students/:id", async (req, res) => {
    try {
      const student = await storage.getStudent(req.params.id);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }
      res.json(student);
    } catch (error) {
      res.status(500).json({ message: "Failed to get student" });
    }
  });

  // Batch routes
  app.post("/api/batches", async (req, res) => {
    try {
      const batchData = insertBatchSchema.parse(req.body);
      const { teacherId } = req.body;
      
      if (!teacherId) {
        return res.status(400).json({ message: "Teacher ID is required" });
      }

      const teacher = await storage.getTeacher(teacherId);
      if (!teacher) {
        return res.status(404).json({ message: "Teacher not found" });
      }

      const batch = await storage.createBatch({ ...batchData, teacherId });
      res.json(batch);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid batch data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create batch" });
    }
  });

  app.get("/api/teachers/:teacherId/batches", async (req, res) => {
    try {
      const batches = await storage.getBatchesByTeacher(req.params.teacherId);
      
      // Get student counts for each batch
      const batchesWithCounts = await Promise.all(
        batches.map(async (batch) => {
          const enrollments = await storage.getEnrollmentsByBatch(batch.id);
          return {
            ...batch,
            studentCount: enrollments.length,
          };
        })
      );

      res.json(batchesWithCounts);
    } catch (error) {
      res.status(500).json({ message: "Failed to get batches" });
    }
  });

  app.get("/api/batches/:batchId/students", async (req, res) => {
    try {
      const batchWithStudents = await storage.getBatchWithStudents(req.params.batchId);
      if (!batchWithStudents) {
        return res.status(404).json({ message: "Batch not found" });
      }
      res.json(batchWithStudents);
    } catch (error) {
      res.status(500).json({ message: "Failed to get batch students" });
    }
  });

  // Enrollment routes
  app.post("/api/enrollments", async (req, res) => {
    try {
      const { batchCode, studentId } = req.body;
      
      if (!batchCode || !studentId) {
        return res.status(400).json({ message: "Batch code and student ID are required" });
      }

      const batch = await storage.getBatchByCode(batchCode);
      if (!batch) {
        return res.status(404).json({ message: "Invalid batch code" });
      }

      const student = await storage.getStudent(studentId);
      if (!student) {
        return res.status(404).json({ message: "Student not found" });
      }

      // Check if already enrolled
      const existingEnrollments = await storage.getEnrollmentsByStudent(studentId);
      const isAlreadyEnrolled = existingEnrollments.some(enrollment => enrollment.batchId === batch.id);
      
      if (isAlreadyEnrolled) {
        return res.status(400).json({ message: "Already enrolled in this batch" });
      }

      const enrollment = await storage.createEnrollment({
        batchId: batch.id,
        studentId,
      });

      // Broadcast real-time update to teacher
      const teacher = await storage.getTeacher(batch.teacherId);
      if (teacher) {
        broadcastToTeacher(teacher.id, {
          type: 'student_joined',
          data: {
            batch,
            student,
            enrollment,
          },
        });
      }

      // Broadcast confirmation to student
      broadcastToStudent(studentId, {
        type: 'batch_joined',
        data: {
          batch,
          teacher,
        },
      });

      res.json({ enrollment, batch });
    } catch (error) {
      res.status(500).json({ message: "Failed to join batch" });
    }
  });

  app.get("/api/students/:studentId/batches", async (req, res) => {
    try {
      const studentBatches = await storage.getStudentBatches(req.params.studentId);
      res.json(studentBatches);
    } catch (error) {
      res.status(500).json({ message: "Failed to get student batches" });
    }
  });

  // Payment routes
  app.patch("/api/enrollments/:batchId/:studentId/payment", async (req, res) => {
    try {
      const { batchId, studentId } = req.params;
      const { status } = req.body;
      
      if (!['paid', 'due'].includes(status)) {
        return res.status(400).json({ message: "Invalid payment status" });
      }

      await storage.updatePaymentStatus(batchId, studentId, status);
      
      // If payment is marked as paid, send confirmation message
      if (status === 'paid') {
        const batch = await storage.getBatch(batchId);
        const student = await storage.getStudent(studentId);
        
        if (batch && student) {
          // Create payment confirmation message
          await storage.createMessage({
            fromId: batch.teacherId,
            toId: studentId,
            batchId,
            content: "Your payment is done",
            type: "payment_confirmation"
          });
          
          // Broadcast real-time confirmation to student
          broadcastToStudent(studentId, {
            type: 'payment_confirmed',
            data: {
              message: 'Your payment is done',
              batch,
            },
          });
        }
      }
      
      res.json({ message: "Payment status updated successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to update payment status" });
    }
  });

  // Message routes
  app.post("/api/messages", async (req, res) => {
    try {
      const messageData = insertMessageSchema.parse(req.body);
      const message = await storage.createMessage(messageData);
      
      // Broadcast message to recipient
      if (messageData.toId.startsWith('STU-')) {
        broadcastToStudent(messageData.toId, {
          type: 'new_message',
          data: { message },
        });
      } else if (messageData.toId.startsWith('TCH-')) {
        broadcastToTeacher(messageData.toId, {
          type: 'new_message',
          data: { message },
        });
      }
      
      res.json(message);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid message data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  app.get("/api/batches/:batchId/messages", async (req, res) => {
    try {
      const messages = await storage.getMessagesByBatch(req.params.batchId);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to get messages" });
    }
  });

  app.get("/api/messages/:userId1/:userId2", async (req, res) => {
    try {
      const { userId1, userId2 } = req.params;
      const messages = await storage.getMessagesBetweenUsers(userId1, userId2);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ message: "Failed to get messages" });
    }
  });

  // Test performance routes
  app.post("/api/test-performances", async (req, res) => {
    try {
      const performanceData = insertTestPerformanceSchema.parse(req.body);
      const performance = await storage.createTestPerformance(performanceData);
      res.json(performance);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid performance data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to save test performance" });
    }
  });

  app.get("/api/students/:studentId/performances", async (req, res) => {
    try {
      const { studentId } = req.params;
      const { batchId } = req.query;
      const performances = await storage.getStudentPerformances(studentId, batchId as string);
      res.json(performances);
    } catch (error) {
      res.status(500).json({ message: "Failed to get student performances" });
    }
  });

  app.get("/api/batches/:batchId/performances", async (req, res) => {
    try {
      const performances = await storage.getBatchPerformances(req.params.batchId);
      res.json(performances);
    } catch (error) {
      res.status(500).json({ message: "Failed to get batch performances" });
    }
  });

  // Login route
  app.post("/api/login", async (req, res) => {
    try {
      const { userId } = req.body;
      
      if (!userId) {
        return res.status(400).json({ message: "User ID is required" });
      }

      // Check if it's a teacher ID
      if (userId.startsWith('TCH-')) {
        const teacher = await storage.getTeacher(userId);
        if (teacher) {
          return res.json({ user: teacher, type: 'teacher' });
        }
      }

      // Check if it's a student ID
      if (userId.startsWith('STU-')) {
        const student = await storage.getStudent(userId);
        if (student) {
          return res.json({ user: student, type: 'student' });
        }
      }

      res.status(404).json({ message: "Invalid user ID" });
    } catch (error) {
      res.status(500).json({ message: "Login failed" });
    }
  });

  return httpServer;
}
