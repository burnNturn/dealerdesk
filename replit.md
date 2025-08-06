# Dealer Tip Tracker Application

## Overview

This is a full-stack web application designed for poker dealers to track their shifts, tips, and earnings across multiple employers. The application provides comprehensive shift management, down tracking (cash games, tournaments, breaks), financial analytics, and employer management capabilities. It's built for dealers who work at multiple casinos or card rooms and need to manage their income across different employers with varying pay structures.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript and Vite for fast development and building
- **UI Library**: shadcn/ui components built on Radix UI primitives for accessible, customizable components
- **Styling**: Tailwind CSS with CSS variables for theming and responsive design
- **State Management**: TanStack Query (React Query) for server state management with optimistic updates
- **Routing**: Wouter for lightweight client-side routing
- **Forms**: React Hook Form with Zod validation for type-safe form handling

### Backend Architecture
- **Runtime**: Node.js with Express.js web framework
- **API Design**: RESTful API endpoints following resource-based conventions
- **Database Integration**: Drizzle ORM with PostgreSQL for type-safe database operations
- **Request Handling**: JSON middleware with URL encoding support for form data
- **Error Handling**: Centralized error middleware with proper HTTP status codes

### Database Design
- **ORM**: Drizzle ORM with schema-first approach using PostgreSQL dialect
- **Schema Structure**:
  - **Employers**: Store employer information with base hourly rates and active status
  - **Shifts**: Track work sessions with clock in/out times and finalization status
  - **Downs**: Individual work periods within shifts (cash games, tournaments, breaks)
  - **Tournament Payouts**: Separate tracking for tournament-based compensation
  - **Pay Periods**: Organize earnings by pay period for reporting
- **Relationships**: Foreign key constraints maintaining data integrity between employers, shifts, and downs

### Development Environment
- **Build System**: Vite for fast development server and optimized production builds
- **TypeScript**: Full type safety across client, server, and shared code
- **Code Organization**: Shared schema types between frontend and backend for consistency
- **Development Tools**: Hot module replacement, runtime error overlay, and TypeScript checking

### Authentication and Security
- Currently designed as single-user application without authentication
- Session-based architecture prepared for future multi-user expansion
- Input validation using Zod schemas on both client and server

### Component Architecture
- **UI Components**: Modular component library with consistent design system
- **Business Logic**: Separated concerns with custom hooks for data fetching
- **Form Handling**: Reusable form components with validation and error handling
- **Time Management**: Utility functions for time calculations, formatting, and duration tracking

## External Dependencies

### Database Services
- **Neon Database**: Serverless PostgreSQL database with connection pooling
- **Drizzle Kit**: Database migration and schema management tools

### UI and Styling
- **Radix UI**: Headless UI components for accessibility and customization
- **Tailwind CSS**: Utility-first CSS framework with custom design tokens
- **Lucide React**: Icon library with consistent iconography

### Development and Build Tools
- **Vite**: Build tool with development server and production optimization
- **TypeScript**: Static type checking and enhanced developer experience
- **ESBuild**: Fast JavaScript bundler for server-side code

### Form and Validation
- **React Hook Form**: Performance-focused form library with minimal re-renders
- **Zod**: Runtime type validation and schema definition
- **Hookform Resolvers**: Integration between React Hook Form and Zod validation

### Data Fetching and State
- **TanStack Query**: Server state management with caching and synchronization
- **Date-fns**: Date manipulation and formatting utilities

### Replit Integration
- **Vite Plugin Runtime Error Modal**: Development error handling overlay
- **Vite Plugin Cartographer**: Replit-specific development tooling (development only)