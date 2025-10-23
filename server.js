require('dotenv').config();
const express = require("express");
const helmet = require('helmet');
const morgan = require('morgan');
const cors = require('cors');
const { insertStudent, fetchStudents, deleteStudent, updateStudent, getStudentById } = require("./backend/dynamoOperations");

const app = express();

// Security, logging and parsing middleware
app.use(helmet());
app.use(morgan('combined'));
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Utility: async handler to centralize try/catch
const asyncHandler = (fn) => (req, res, next) => {
	Promise.resolve(fn(req, res, next)).catch(next);
};

// Simple validation middleware for student payloads
const validateStudentForCreate = (req, res, next) => {
	const { name, age, grade } = req.body;
	if (!name || typeof name !== 'string') return res.status(400).json({ error: 'Name is required and must be a string' });
	if (age === undefined || typeof age !== 'number' || age <= 0) return res.status(400).json({ error: 'Age is required and must be a positive number' });
	if (!grade || typeof grade !== 'string') return res.status(400).json({ error: 'Grade is required and must be a string' });
	next();
};

const validateStudentForUpdate = (req, res, next) => {
	const { name, age, grade } = req.body;
	if (name !== undefined && typeof name !== 'string') return res.status(400).json({ error: 'If provided, name must be a string' });
	if (age !== undefined && (typeof age !== 'number' || age <= 0)) return res.status(400).json({ error: 'If provided, age must be a positive number' });
	if (grade !== undefined && typeof grade !== 'string') return res.status(400).json({ error: 'If provided, grade must be a string' });
	next();
};

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Route to fetch all students
app.get("/api/students", asyncHandler(async (req, res) => {
    const students = await fetchStudents();
    res.json(students);
}));

// Route to fetch a single student by ID
app.get("/api/students/:id", asyncHandler(async (req, res) => {
    const student = await getStudentById(req.params.id);
    if (student) {
        res.json(student);
    } else {
        res.status(404).json({ error: "Student not found" });
    }
}));

// Route to insert a new student
app.post("/api/students", validateStudentForCreate, asyncHandler(async (req, res) => {
    const result = await insertStudent(req.body);
	// If insertStudent returns created item or ID, include it; otherwise send default message
	if (result && (result.studentId || result.Item || result.Attributes)) {
		return res.status(201).json({ message: "Student added successfully", data: result });
	}
    res.status(201).json({ message: "Student added successfully" });
}));

// Route to update a student
app.put('/api/students/:id', validateStudentForUpdate, asyncHandler(async (req, res) => {
    const studentID = req.params.id;
    const updatedData = req.body;

    await updateStudent(studentID, updatedData);
    res.status(200).json({ message: "Student updated successfully" });
}));

// Route to delete a student
app.delete("/api/students/:id", asyncHandler(async (req, res) => {
    await deleteStudent(req.params.id);
    res.json({ message: "Student deleted successfully" });
}));

// Centralized error handler
app.use((err, req, res, next) => {
	console.error(err && err.stack ? err.stack : err);
	res.status(err && err.status ? err.status : 500).json({ error: err && err.message ? err.message : 'Internal Server Error' });
});

// Start the server with configurable port and graceful shutdown
const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

// Graceful shutdown
const shutdown = (signal) => {
	console.log(`Received ${signal}. Shutting down gracefully.`);
	server.close(() => {
		console.log('Closed out remaining connections.');
		process.exit(0);
	});
	// Force close after timeout
	setTimeout(() => {
		console.error('Forcing shutdown.');
		process.exit(1);
	}, 10000);
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

// Catch unhandled errors
process.on('unhandledRejection', (reason) => {
	console.error('Unhandled Rejection:', reason);
});
process.on('uncaughtException', (err) => {
	console.error('Uncaught Exception:', err);
	process.exit(1);
});