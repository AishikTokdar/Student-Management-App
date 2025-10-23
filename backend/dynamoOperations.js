require('dotenv').config();
const { 
  DynamoDBClient, 
  PutItemCommand, 
  ScanCommand, 
  DeleteItemCommand, 
  UpdateItemCommand,
  GetItemCommand 
} = require("@aws-sdk/client-dynamodb");
const { marshall, unmarshall } = require("@aws-sdk/util-dynamodb");
const { v4: uuidv4 } = require('uuid');

const REGION = process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || "ap-south-1";
const TABLE_NAME = process.env.STUDENTS_TABLE_NAME || "StudentRecords";

const dynamoClient = new DynamoDBClient({ region: REGION });

// Helper: normalize and coerce expected fields
function buildStudentItem(input = {}) {
	// allow both camelCase and PascalCase keys
	const get = (keys) => keys.map(k => input[k]).find(v => v !== undefined);
	const name = get(['Name', 'name']);
	const age = get(['Age', 'age']) !== undefined ? Number(get(['Age', 'age'])) : undefined;
	const department = get(['Department', 'department']);
	const gpa = get(['GPA', 'gpa']) !== undefined ? Number(get(['GPA', 'gpa'])) : undefined;
	const yearOfStudy = get(['YearOfStudy', 'yearOfStudy']) !== undefined ? Number(get(['YearOfStudy', 'yearOfStudy'])) : undefined;
	const studentId = (get(['StudentID', 'studentId']) || '').toString().trim();

	const now = new Date().toISOString();

	return {
		StudentID: studentId || uuidv4(),
		Name: name,
		Age: Number.isNaN(age) ? undefined : age,
		Department: department,
		GPA: Number.isNaN(gpa) ? undefined : gpa,
		YearOfStudy: Number.isNaN(yearOfStudy) ? undefined : yearOfStudy,
		createdAt: input.createdAt || now,
		updatedAt: now
	};
}

// Insert a student (returns the created StudentID and item)
async function insertStudent(student) {
	const item = buildStudentItem(student);
	// remove undefined values while marshalling
	const params = {
		TableName: TABLE_NAME,
		Item: marshall(item, { removeUndefinedValues: true }),
	};

	try {
		await dynamoClient.send(new PutItemCommand(params));
		return { StudentID: item.StudentID, item };
	} catch (err) {
		console.error("Error inserting student:", err);
		throw err;
	}
}

// Fetch all students (returns array of plain objects)
async function fetchStudents() {
	const params = { TableName: TABLE_NAME };
	try {
		const data = await dynamoClient.send(new ScanCommand(params));
		if (!data.Items) return [];
		return data.Items.map(unmarshall);
	} catch (err) {
		console.error("Error fetching students:", err);
		throw err;
	}
}

// Delete by StudentID
async function deleteStudent(studentID) {
	if (!studentID) throw new Error('studentID is required for delete');
	const params = {
		TableName: TABLE_NAME,
		Key: marshall({ StudentID: studentID }),
	};
	try {
		await dynamoClient.send(new DeleteItemCommand(params));
		return { StudentID: studentID };
	} catch (err) {
		console.error("Error deleting student:", err);
		throw err;
	}
}

// Update student: builds dynamic UpdateExpression and returns the updated item
async function updateStudent(studentID, updatedData = {}) {
	if (!studentID) throw new Error('studentID is required for update');

	// map incoming to canonical keys and coerce numbers
	const candidate = buildStudentItem({ ...updatedData, StudentID: studentID });
	// we don't want to overwrite createdAt; only update mutable fields and updatedAt
	const updatableFields = ['Name', 'Age', 'Department', 'GPA', 'YearOfStudy'];
	const expressionParts = [];
	const attrNames = {};
	const rawValues = {};

	updatableFields.forEach((field) => {
		if (candidate[field] !== undefined) {
			const placeholder = `:${field}`;
			const nameKey = `#${field}`;
			expressionParts.push(`${nameKey} = ${placeholder}`);
			attrNames[nameKey] = field;
			rawValues[placeholder] = candidate[field];
		}
	});

	// always update updatedAt
	expressionParts.push('#updatedAt = :updatedAt');
	attrNames['#updatedAt'] = 'updatedAt';
	rawValues[':updatedAt'] = candidate.updatedAt;

	if (expressionParts.length === 0) {
		throw new Error('No valid fields provided to update');
	}

	const UpdateExpression = 'SET ' + expressionParts.join(', ');
	const ExpressionAttributeNames = attrNames;
	const ExpressionAttributeValues = marshall(rawValues, { removeUndefinedValues: true });

	const params = {
		TableName: TABLE_NAME,
		Key: marshall({ StudentID: studentID }),
		UpdateExpression,
		ExpressionAttributeNames,
		ExpressionAttributeValues,
		ReturnValues: "ALL_NEW"
	};

	try {
		const result = await dynamoClient.send(new UpdateItemCommand(params));
		const updated = result.Attributes ? unmarshall(result.Attributes) : null;
		return updated;
	} catch (err) {
		console.error("Error updating student:", err);
		throw err;
	}
}

// Get single student by ID
async function getStudentById(studentID) {
	if (!studentID) return null;
	const params = {
		TableName: TABLE_NAME,
		Key: marshall({ StudentID: studentID }),
	};
	try {
		const { Item } = await dynamoClient.send(new GetItemCommand(params));
		return Item ? unmarshall(Item) : null;
	} catch (err) {
		console.error("Error fetching student by ID:", err);
		throw err;
	}
}

module.exports = { insertStudent, fetchStudents, deleteStudent, updateStudent, getStudentById };