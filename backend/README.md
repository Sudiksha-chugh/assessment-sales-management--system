# Sales Management Backend

## Overview
RESTful API for retail sales management with advanced filtering, searching, sorting and pagination.

## Tech Stack
- Node.js & Express.js
- MongoDB with Mongoose
- CSV Parser for data import

## Search Implementation
Case-insensitive regex search on customerName and phoneNumber fields with MongoDB text indexing for performance.

## Filter Implementation
Multi-select filters using MongoDB $in operator. Supports combined filters with dynamic query building.

## Sorting Implementation
Configurable sorting on date, quantity, and customerName with ascending/descending order.

## Pagination Implementation
Skip-limit pagination with metadata (currentPage, totalPages, totalItems).

## Setup Instructions
```bash
cd backend
npm install
# Add .env file with MONGODB_URI
npm run dev
```