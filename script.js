const modal = document.getElementById("taskModal");
const addBtn = document.getElementById("addTaskBtn");
const createBtn = document.getElementById("createTask");
const search = document.getElementById("search");
const theme = document.getElementById("themeToggle");

let tasks = JSON.parse(localStorage.getItem("kanban")) || [];

/* THEME */
if (localStorage.getItem("theme") === "dark") document.documentElement.classList.add("dark");
theme.onclick = () => {
    document.documentElement.classList.toggle("dark");
    localStorage.setItem("theme", document.documentElement.classList.contains("dark") ? "dark" : "light");
};

addBtn.onclick = () => modal.classList.remove("hidden");

/* CREATE */
createBtn.onclick = () => {
    const title = taskTitle.value;
    if (!title) return;

    tasks.push({
        id: Date.now(),
        title,
        desc: taskDesc.value,
        priority: taskPriority.value,
        date: taskDate.value,
        subtasks: taskSubtasks.value.split(",").filter(s => s),
        completed: [],
        column: "todo"
    });
    save(); modal.classList.add("hidden"); render();
};

function save() { localStorage.setItem("kanban", JSON.stringify(tasks)); }

/* RENDER */
function render() {

    tasks.sort((a, b) => {
        if (!a.date) return 1;
        if (!b.date) return -1;
        return a.date.localeCompare(b.date);
    });

    document.querySelectorAll(".task-list").forEach(c => c.innerHTML = "");

    let filter = search.value.toLowerCase();
    const today = new Date().toISOString().split("T")[0];

    tasks.forEach(task => {
        if (!task.title.toLowerCase().includes(filter)) return;

        let progress = task.subtasks.length ? (task.completed.length / task.subtasks.length) * 100 : 0;
        let overdue = (task.date && task.date < today) ? "overdue" : "";

        let div = document.createElement("div");
        div.className = `task ${task.priority} ${overdue}`;
        div.draggable = true;
        div.dataset.id = task.id;

        let subs = "";
        task.subtasks.forEach((s, i) => {
            let checked = task.completed.includes(i) ? "checked" : "";
            subs += `<label class="subtask">
<input type="checkbox" ${checked} onchange="toggleSubtask(${task.id},${i})">${s}
</label>`;
        });

        div.innerHTML = `
<strong contenteditable="true" onblur="renameTask(${task.id},this.innerText)">${task.title}</strong>
<p>${task.desc}</p>
<small>📅 ${task.date || "No date"}</small>
<div class="progress"><div style="width:${progress}%"></div></div>
${subs}
<button onclick="deleteTask(${task.id})">🗑</button>
`;

        addDrag(div);
        document.getElementById(task.column).appendChild(div);
    });

    ["todo", "progress", "done"].forEach(col => {
        document.getElementById(col + "-count").innerText = tasks.filter(t => t.column === col).length;
    });
}

/* EDIT */
function renameTask(id, newTitle) {
    let t = tasks.find(t => t.id == id); t.title = newTitle; save();
}

/* SUBTASK */
function toggleSubtask(id, i) {
    let t = tasks.find(t => t.id == id);
    if (t.completed.includes(i)) t.completed = t.completed.filter(x => x !== i);
    else t.completed.push(i);
    save(); render();
}

/* DELETE */
function deleteTask(id) { tasks = tasks.filter(t => t.id !== id); save(); render(); }

/* DRAG */
function addDrag(task) {
    task.addEventListener("dragstart", () => task.classList.add("dragging"));
    task.addEventListener("dragend", () => task.classList.remove("dragging"));
}

document.querySelectorAll(".task-list").forEach(col => {
    col.addEventListener("dragover", e => {
        e.preventDefault();
        let dragging = document.querySelector(".dragging");
        if (dragging) col.appendChild(dragging);
    });

    col.addEventListener("drop", () => {
        let id = document.querySelector(".dragging").dataset.id;
        let t = tasks.find(t => t.id == id);
        t.column = col.id; save();
    });
});

/* SEARCH */
search.oninput = render;

/* EXPORT */
function exportBoard() {
    const data = JSON.stringify(tasks, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "kanban-backup.json";
    a.click();
}

/* IMPORT */
importFile.onchange = e => {
    const file = e.target.files[0];
    const r = new FileReader();
    r.onload = () => { tasks = JSON.parse(r.result); save(); render(); };
    r.readAsText(file);
};

render();
