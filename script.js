let semesters = [];
let cgpaCalculated = false;
const MAX_SEMESTERS = 8;

// ---------- Utilities ----------
function uid() {
    return '_' + Math.random().toString(36).substr(2, 9);
}

function computeGPA(courses) {
    let totalCredit = 0;
    let totalPoints = 0;

    courses.forEach(c => {
        totalCredit += c.credit;
        totalPoints += c.credit * c.gradePoint;
    });

    return {
        totalCredit,
        gpa: totalCredit ? totalPoints / totalCredit : 0
    };
}

// ---------- Data Creators ----------
function createCourse() {
    return {
        id: uid(),
        code: "",
        title: "",
        credit: 0, // default 0
        percent: "",
        gradePoint: 0
    };
}

function createSemester() {
    return {
        id: uid(),
        name: "Semester " + (semesters.length + 1),
        courses: []
    };
}

// ---------- Grading ----------
function getGPFromPercent(p) {
    p = Number(p);
    if (p >= 85) return { grade: "A", gpa: 4.00 };
    if (p >= 80) return { grade: "A-", gpa: 3.70 };
    if (p >= 75) return { grade: "B+", gpa: 3.30 };
    if (p >= 70) return { grade: "B", gpa: 3.00 };
    if (p >= 65) return { grade: "B-", gpa: 2.70 };
    if (p >= 61) return { grade: "C+", gpa: 2.30 };
    if (p >= 58) return { grade: "C", gpa: 2.00 };
    if (p >= 55) return { grade: "C-", gpa: 1.70 };
    return { grade: "F", gpa: 0.00 };
}

// ---------- Course Row ----------
function createCourseRow(course, semester) {
    const tr = document.createElement("tr");

    tr.innerHTML = `
        <td><input class="form-control code"></td>
        <td><input class="form-control title"></td>
        <td><input type="number" class="form-control credit" min="0" max="4"></td>
        <td><input class="form-control gpa" readonly></td>
        <td><input class="form-control grade" readonly></td>
        <td><input type="number" class="form-control percent" min="0" max="100"></td>
        <td><button class="btn btn-danger btn-sm remove-btn">Remove</button></td>
    `;

    // Restore previous values
    tr.querySelector(".code").value = course.code;
    tr.querySelector(".title").value = course.title;
    tr.querySelector(".credit").value = course.credit;
    tr.querySelector(".percent").value = course.percent;
    tr.querySelector(".gpa").value = course.gradePoint.toFixed(2);
    tr.querySelector(".grade").value =
        course.percent !== "" ? getGPFromPercent(course.percent).grade : "";

    // Save inputs
    tr.querySelector(".code").oninput = e => course.code = e.target.value;
    tr.querySelector(".title").oninput = e => course.title = e.target.value;

    // Credit input (integer only)
    tr.querySelector(".credit").oninput = e => {
        let v = Math.round(Number(e.target.value)); // round to nearest integer
        if (v < 0) v = 0;
        if (v > 4) v = 4;
        e.target.value = v;
        course.credit = v;
        updateCGPA();
    };

    // Percent input
    tr.querySelector(".percent").oninput = e => {
        let v = e.target.value.slice(0, 3);
        if (v > 100) v = 100;
        e.target.value = v;

        course.percent = v;
        const r = getGPFromPercent(v);
        course.gradePoint = r.gpa;

        tr.querySelector(".gpa").value = r.gpa.toFixed(2);
        tr.querySelector(".grade").value = r.grade;
        updateCGPA();
    };

    // Remove course
    tr.querySelector(".remove-btn").onclick = () => {
        semester.courses = semester.courses.filter(c => c.id !== course.id);
        render();
    };

    return tr;
}

// ---------- GPA / CGPA ----------
function updateCGPA() {
    let totalCredits = 0;

    semesters.forEach(sem => {
        const gp = computeGPA(sem.courses);
        document.querySelector(`#${sem.id} .sem-gpa`).textContent =
            gp.gpa.toFixed(2);
        totalCredits += gp.totalCredit;
    });

    document.getElementById("total-credits").textContent = totalCredits;
    document.getElementById("sem-count").textContent = semesters.length;

    document.getElementById("calc-cgpa-btn").disabled =
        semesters.length < 2 || cgpaCalculated;

    document.getElementById("cgpa-msg").textContent =
        semesters.length >= 2 && !cgpaCalculated
            ? "Click 'Calculate CGPA' to lock this stage"
            : "";
}

// ---------- CGPA Button ----------
document.getElementById("calc-cgpa-btn").onclick = () => {
    let credits = 0, points = 0;

    semesters.forEach(s => {
        const g = computeGPA(s.courses);
        credits += g.totalCredit;
        points += g.totalCredit * g.gpa;
    });

    document.getElementById("cgpa-display").textContent =
        credits ? (points / credits).toFixed(2) : "--";

    cgpaCalculated = true;
    lockInputs();

    document.getElementById("cgpa-msg").textContent =
        "CGPA calculated. Add next semester to continue.";
};

// ---------- Lock ----------
function lockInputs() {
    document.querySelectorAll("input, .add-course-btn, .remove-btn")
        .forEach(e => e.disabled = true);
}

// ---------- Render ----------
function render() {
    const container = document.getElementById("semesters");
    container.innerHTML = "";

    semesters.forEach(semester => {
        const div = document.createElement("div");
        div.id = semester.id;
        div.className = "mb-4";

        div.innerHTML = `
            <h4>${semester.name}</h4>
            <table class="table table-bordered">
                <thead>
                    <tr>
                        <th>Code</th>
                        <th>Title</th>
                        <th>Credit</th>
                        <th>GPA</th>
                        <th>Grade</th>
                        <th>%</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody></tbody>
            </table>
            <button class="btn btn-primary btn-sm add-course-btn">Add Course</button>
            <div class="mt-2">
                <strong>Semester GPA:</strong>
                <span class="sem-gpa">0.00</span>
            </div>
        `;

        const tbody = div.querySelector("tbody");
        semester.courses.forEach(c =>
            tbody.appendChild(createCourseRow(c, semester))
        );

        div.querySelector(".add-course-btn").onclick = () => {
            semester.courses.push(createCourse());
            render();
        };

        container.appendChild(div);
    });

    updateCGPA();
}

// ---------- Buttons ----------
document.getElementById("add-sem-btn").onclick = () => {
    if (semesters.length >= MAX_SEMESTERS) {
        alert("Maximum 8 semesters allowed");
        return;
    }

    cgpaCalculated = false;
    document.getElementById("cgpa-display").textContent = "--";
    document.getElementById("cgpa-msg").textContent = "";

    semesters.push(createSemester());
    render();
};

document.getElementById("reset-btn").onclick = () => {
    if (confirm("Reset all data?")) {
        semesters = [];
        cgpaCalculated = false;
        document.getElementById("cgpa-display").textContent = "--";
        document.getElementById("cgpa-msg").textContent = "";
        render();
    }
};

// ---------- Init ----------
render();
