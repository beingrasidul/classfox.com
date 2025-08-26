# ClassFox - Teacher-Student Management System

## Overview

ClassFox is a full-stack web application that connects teachers and students through a batch-based classroom management system. Teachers can create batches for their subjects and generate unique batch codes for students to join. Students can join multiple batches using these codes. The application features real-time updates via WebSockets, allowing instant notifications when students join batches.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **Routing**: Wouter for client-side routing with dedicated pages for teachers and students
- **State Management**: TanStack Query for server state management and caching
- **UI Components**: Shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens and dark mode support
- **Forms**: React Hook Form with Zod validation for type-safe form handling

### Backend Architecture
- **Framework**: Express.js with TypeScript running on Node.js
- **API Design**: RESTful API with dedicated routes for teachers, students, batches, and enrollments
- **Real-time Communication**: WebSocket server for live notifications between teachers and students
- **Data Storage**: In-memory storage implementation with interface for easy database migration
- **Validation**: Zod schemas for request/response validation and type safety

### Database Schema Design
- **Teachers**: ID, name, creation timestamp
- **Students**: ID, name, age, class, school, creation timestamp  
- **Batches**: ID, teacher reference, name, subject, unique code, creation timestamp
- **Enrollments**: ID, batch reference, student reference, join timestamp
- **Migration Ready**: Drizzle ORM configured for PostgreSQL migration

### Authentication & Authorization
- **Simple ID-based Authentication**: Users authenticate with unique generated IDs
- **Session Management**: Local storage for client-side session persistence
- **Role-based Access**: Separate dashboards and permissions for teachers vs students
- **No Traditional Auth**: Simplified approach without passwords or complex auth flows

### Real-time Features
- **WebSocket Integration**: Bidirectional communication for instant updates
- **Event Broadcasting**: Teachers receive notifications when students join their batches
- **Connection Management**: Proper client tracking and cleanup for WebSocket connections
- **Fallback Handling**: Graceful degradation when WebSocket connections fail

## External Dependencies

### Core Dependencies
- **@neondatabase/serverless**: PostgreSQL database adapter for production deployment
- **drizzle-orm**: Type-safe ORM with PostgreSQL dialect support
- **express**: Web framework for REST API and WebSocket server
- **ws**: WebSocket implementation for real-time communication
- **@tanstack/react-query**: Data fetching and caching for React frontend

### UI and Styling
- **@radix-ui/***: Comprehensive set of accessible UI primitives
- **tailwindcss**: Utility-first CSS framework with custom configuration
- **class-variance-authority**: Type-safe CSS class variance utility
- **lucide-react**: Icon library with consistent design system

### Development Tools
- **vite**: Fast build tool with hot module replacement
- **typescript**: Type safety across the entire application
- **@replit/vite-plugin-runtime-error-modal**: Development error handling
- **drizzle-kit**: Database migration and schema management tools

### Validation and Forms
- **zod**: Schema validation for both client and server
- **react-hook-form**: Performant form handling with validation
- **@hookform/resolvers**: Zod integration for form validation

The application is designed for easy deployment on Replit with minimal configuration, featuring a monorepo structure that serves both frontend and backend from a single codebase.