// Utility: show notification instead of alert
function showNotification(message, type = 'info', timeout = 3000) {
    const el = document.getElementById('notification');
    el.className = `notification ${type}`;
    el.textContent = message;
    el.style.display = 'block';
    setTimeout(() => { el.style.display = 'none'; }, timeout);
}

// Utility: show/hide global loader
function setLoader(visible) {
    const loader = document.getElementById('globalLoader');
    loader.style.display = visible ? 'block' : 'none';
    loader.setAttribute('aria-hidden', visible ? 'false' : 'true');
}

// small sanitizer/truncate for UI
function safeText(value, max = 80) {
    if (value === undefined || value === null) return '';
    const s = String(value);
    return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

// Replace window.onload with DOMContentLoaded to ensure elements exist
window.addEventListener('DOMContentLoaded', async () => {
    await fetchStudents();
});

// Handle form submission to add a new student
document.getElementById('studentForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const addBtn = document.getElementById('addButton');
    addBtn.disabled = true;
    setLoader(true);

    const studentData = {
        StudentID: (document.getElementById('studentID').value || '').trim(),
        Name: document.getElementById('name').value.trim(),
        Age: parseInt(document.getElementById('age').value, 10),
        Department: document.getElementById('department').value.trim(),
        GPA: parseFloat(document.getElementById('gpa').value),
        YearOfStudy: parseInt(document.getElementById('yearOfStudy').value, 10),
    };

    try {
        const response = await fetch('/api/students', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(studentData),
        });

        if (response.ok) {
            showNotification('Student added successfully!', 'success');
            document.getElementById('studentForm').reset();
            await fetchStudents();
        } else {
            const err = await response.json().catch(() => null);
            showNotification(err && err.error ? err.error : 'Failed to add student.', 'error', 5000);
        }
    } catch (error) {
        console.error('Error adding student:', error);
        showNotification('An error occurred while adding the student.', 'error', 5000);
    } finally {
        addBtn.disabled = false;
        setLoader(false);
    }
});

// Fetch all students from the backend
async function fetchStudents() {
    setLoader(true);
    try {
        const response = await fetch('/api/students');
        if (!response.ok) {
            showNotification('Failed to fetch students.', 'error');
            return;
        }
        const students = await response.json();
        const studentTableBody = document.getElementById('studentTableBody');
        const emptyState = document.getElementById('emptyState');

        studentTableBody.innerHTML = '';

        if (!students || students.length === 0) {
            emptyState.style.display = 'block';
            return;
        } else {
            emptyState.style.display = 'none';
        }

        students.forEach((student) => {
            const row = document.createElement('tr');

            row.innerHTML = `
                <td>${safeText(student.StudentID || student.studentId || '')}</td>
                <td>${safeText(student.Name || student.name || '')}</td>
                <td>${safeText(student.Age ?? student.age ?? '')}</td>
                <td>${safeText(student.Department || student.department || '')}</td>
                <td>${safeText(student.GPA ?? student.gpa ?? '')}</td>
                <td>${safeText(student.YearOfStudy ?? student.yearOfStudy ?? '')}</td>
                <td>
                    <button class="update" onclick="showUpdateForm('${encodeURIComponent(student.StudentID || student.studentId || '')}')">Update</button>
                    <button class="delete" onclick="deleteStudent('${encodeURIComponent(student.StudentID || student.studentId || '')}')">Delete</button>
                </td>
            `;
            studentTableBody.appendChild(row);
        });
    } catch (error) {
        console.error('Error fetching students:', error);
        showNotification('An error occurred while fetching students.', 'error');
    } finally {
        setLoader(false);
    }
}

// Show the update form and populate it with student data
async function showUpdateForm(studentID) {
    const decodedID = decodeURIComponent(studentID);
    setLoader(true);
    try {
        const response = await fetch(`/api/students/${decodedID}`);
        if (!response.ok) {
            showNotification('Failed to fetch student data.', 'error');
            return;
        }
        const student = await response.json();

        document.getElementById("updateStudentID").value = student.StudentID || student.studentId || decodedID;
        document.getElementById("updateName").value = student.Name || student.name || '';
        document.getElementById("updateAge").value = student.Age ?? student.age ?? '';
        document.getElementById("updateDepartment").value = student.Department || student.department || '';
        document.getElementById("updateGPA").value = student.GPA ?? student.gpa ?? '';
        document.getElementById("updateYearOfStudy").value = student.YearOfStudy ?? student.yearOfStudy ?? '';

        document.getElementById("updateForm").style.display = "block";
        document.getElementById("updateForm").setAttribute('aria-hidden', 'false');
    } catch (error) {
        console.error('Error fetching student data for update:', error);
        showNotification('An error occurred while fetching student data for update.', 'error');
    } finally {
        setLoader(false);
    }
}

// Close update modal helpers
document.getElementById('closeUpdate').addEventListener('click', () => {
    document.getElementById('updateForm').style.display = 'none';
    document.getElementById('updateForm').setAttribute('aria-hidden', 'true');
});
document.getElementById('cancelUpdate').addEventListener('click', () => {
    document.getElementById('updateForm').style.display = 'none';
    document.getElementById('updateForm').setAttribute('aria-hidden', 'true');
});
// Close modal by clicking outside
document.getElementById('updateForm').addEventListener('click', (e) => {
    if (e.target === document.getElementById('updateForm')) {
        document.getElementById('updateForm').style.display = 'none';
        document.getElementById('updateForm').setAttribute('aria-hidden', 'true');
    }
});
// Close modal with Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const modal = document.getElementById('updateForm');
        if (modal && modal.style.display === 'block') {
            modal.style.display = 'none';
            modal.setAttribute('aria-hidden', 'true');
        }
    }
});

// Handle the update student functionality
document.getElementById("updateButton").addEventListener("click", async (event) => {
    event.preventDefault();
    const updateBtn = document.getElementById('updateButton');
    updateBtn.disabled = true;
    setLoader(true);

    const studentID = document.getElementById("updateStudentID").value;
    const updatedData = {
        Name: document.getElementById("updateName").value.trim(),
        Age: parseInt(document.getElementById("updateAge").value, 10),
        Department: document.getElementById("updateDepartment").value.trim(),
        GPA: parseFloat(document.getElementById("updateGPA").value),
        YearOfStudy: parseInt(document.getElementById("updateYearOfStudy").value, 10),
    };

    try {
        const response = await fetch(`/api/students/${encodeURIComponent(studentID)}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(updatedData),
        });

        if (response.ok) {
            showNotification("Student updated successfully!", "success");
            await fetchStudents();
            document.getElementById("updateForm").style.display = "none";
            document.getElementById("updateForm").setAttribute('aria-hidden', 'true');
        } else {
            const err = await response.json().catch(() => null);
            showNotification(err && err.error ? err.error : "Failed to update student.", "error", 5000);
        }
    } catch (error) {
        console.error("Error updating student: ", error);
        showNotification("An error occurred while updating the student.", "error", 5000);
    } finally {
        updateBtn.disabled = false;
        setLoader(false);
    }
});

// Delete a student (with confirmation)
async function deleteStudent(StudentID) {
    const decodedID = decodeURIComponent(StudentID);
    if (!confirm('Are you sure you want to delete this student?')) return;

    setLoader(true);
    try {
        const response = await fetch(`/api/students/${encodeURIComponent(decodedID)}`, { method: 'DELETE' });

        if (response.ok) {
            showNotification('Student deleted successfully!', 'success');
            await fetchStudents();
        } else {
            const err = await response.json().catch(() => null);
            showNotification(err && err.error ? err.error : 'Failed to delete student.', 'error', 5000);
        }
    } catch (error) {
        console.error('Error deleting student:', error);
        showNotification('An error occurred while deleting the student.', 'error', 5000);
    } finally {
        setLoader(false);
    }
}