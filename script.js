// ===== State =====
// Each task: { id, text, category, date, time, completed }
let tasks = JSON.parse(localStorage.getItem('skillcraft_tasks')) || [];
let currentFilter = 'all';
let editingTaskId = null;

// ===== DOM References =====
const taskForm = document.getElementById('taskForm');
const taskInput = document.getElementById('taskInput');
const taskDate = document.getElementById('taskDate');
const taskTime = document.getElementById('taskTime');
const taskCategory = document.getElementById('taskCategory');

const taskList = document.getElementById('taskList');
const emptyStateMsg = document.getElementById('emptyStateMsg');
const taskStats = document.getElementById('taskStats');
const filterBtns = document.querySelectorAll('.filter-btn');
const clearCompletedBtn = document.getElementById('clearCompletedBtn');

const editModal = document.getElementById('editModal');
const editTaskInput = document.getElementById('editTaskInput');
const editTaskDate = document.getElementById('editTaskDate');
const editTaskTime = document.getElementById('editTaskTime');
const editTaskCategory = document.getElementById('editTaskCategory');
const saveEditBtn = document.getElementById('saveEditBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');

/**
 * Saves the current tasks array to localStorage for persistence.
 */
function saveTasks() {
  localStorage.setItem('skillcraft_tasks', JSON.stringify(tasks));
}

/**
 * Formats a date string (YYYY-MM-DD) into a readable short format.
 */
function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr + 'T00:00:00');
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

/**
 * Formats a 24-hour time string (HH:MM) into 12-hour format with AM/PM.
 */
function formatTime(timeStr) {
  if (!timeStr) return '';
  const [hour, minute] = timeStr.split(':');
  const hourNum = parseInt(hour, 10);
  const period = hourNum >= 12 ? 'PM' : 'AM';
  const displayHour = hourNum % 12 === 0 ? 12 : hourNum % 12;
  return `${displayHour}:${minute} ${period}`;
}

/**
 * Renders the task list based on the current filter (all/active/completed).
 */
function renderTasks() {
  taskList.innerHTML = '';

  const filteredTasks = tasks.filter((task) => {
    if (currentFilter === 'active') return !task.completed;
    if (currentFilter === 'completed') return task.completed;
    return true;
  });

  emptyStateMsg.style.display = filteredTasks.length === 0 ? 'block' : 'none';

  filteredTasks.forEach((task) => {
    const li = document.createElement('li');
    li.className = `task-item ${task.completed ? 'completed' : ''}`;
    li.dataset.id = task.id;

    const dateTimeDisplay = task.date || task.time
      ? `<span class="task-datetime">📅 ${formatDate(task.date)} ${task.time ? formatTime(task.time) : ''}</span>`
      : '';

    li.innerHTML = `
      <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} />
      <div class="task-content">
        <div class="task-text">${escapeHtml(task.text)}</div>
        <div class="task-meta">
          <span class="task-tag">${task.category}</span>
          ${dateTimeDisplay}
        </div>
      </div>
      <div class="task-actions">
        <button class="icon-btn edit-btn" title="Edit">✏️</button>
        <button class="icon-btn delete-btn" title="Delete">🗑️</button>
      </div>
    `;

    taskList.appendChild(li);
  });

  updateStats();
}

/**
 * Escapes HTML special characters to prevent injection when rendering task text.
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Updates the "X tasks remaining" counter based on incomplete tasks.
 */
function updateStats() {
  const remaining = tasks.filter((t) => !t.completed).length;
  taskStats.textContent = `${remaining} task${remaining !== 1 ? 's' : ''} remaining`;
}

/**
 * Adds a new task to the list using the form's current values.
 */
function addTask(event) {
  event.preventDefault();

  const text = taskInput.value.trim();
  if (!text) return;

  const newTask = {
    id: Date.now().toString(),
    text,
    category: taskCategory.value,
    date: taskDate.value,
    time: taskTime.value,
    completed: false
  };

  tasks.unshift(newTask); // newest task appears at top
  saveTasks();
  renderTasks();

  // Reset form
  taskForm.reset();
  taskInput.focus();
}

/**
 * Toggles a task's completed state.
 */
function toggleComplete(taskId) {
  const task = tasks.find((t) => t.id === taskId);
  if (task) {
    task.completed = !task.completed;
    saveTasks();
    renderTasks();
  }
}

/**
 * Deletes a task from the list after user confirmation.
 */
function deleteTask(taskId) {
  tasks = tasks.filter((t) => t.id !== taskId);
  saveTasks();
  renderTasks();
}

/**
 * Opens the edit modal and pre-fills it with the selected task's data.
 */
function openEditModal(taskId) {
  const task = tasks.find((t) => t.id === taskId);
  if (!task) return;

  editingTaskId = taskId;
  editTaskInput.value = task.text;
  editTaskDate.value = task.date;
  editTaskTime.value = task.time;
  editTaskCategory.value = task.category;

  editModal.classList.add('active');
  editTaskInput.focus();
}

/**
 * Closes the edit modal without saving.
 */
function closeEditModal() {
  editModal.classList.remove('active');
  editingTaskId = null;
}

/**
 * Saves changes made in the edit modal back to the task list.
 */
function saveEdit() {
  const newText = editTaskInput.value.trim();
  if (!newText) {
    alert('Task text cannot be empty.');
    return;
  }

  const task = tasks.find((t) => t.id === editingTaskId);
  if (task) {
    task.text = newText;
    task.date = editTaskDate.value;
    task.time = editTaskTime.value;
    task.category = editTaskCategory.value;
    saveTasks();
    renderTasks();
  }

  closeEditModal();
}

/**
 * Removes all completed tasks from the list.
 */
function clearCompleted() {
  tasks = tasks.filter((t) => !t.completed);
  saveTasks();
  renderTasks();
}

/**
 * Sets the active filter and re-renders the task list.
 */
function setFilter(filter) {
  currentFilter = filter;
  filterBtns.forEach((btn) => btn.classList.toggle('active', btn.dataset.filter === filter));
  renderTasks();
}

// ===== Event Delegation for Task List (checkbox, edit, delete) =====
taskList.addEventListener('click', (event) => {
  const taskItem = event.target.closest('.task-item');
  if (!taskItem) return;
  const taskId = taskItem.dataset.id;

  if (event.target.classList.contains('task-checkbox')) {
    toggleComplete(taskId);
  } else if (event.target.classList.contains('edit-btn')) {
    openEditModal(taskId);
  } else if (event.target.classList.contains('delete-btn')) {
    deleteTask(taskId);
  }
});

// ===== Other Event Listeners =====
taskForm.addEventListener('submit', addTask);
clearCompletedBtn.addEventListener('click', clearCompleted);
saveEditBtn.addEventListener('click', saveEdit);
cancelEditBtn.addEventListener('click', closeEditModal);

filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => setFilter(btn.dataset.filter));
});

// Close modal if user clicks outside the modal box
editModal.addEventListener('click', (event) => {
  if (event.target === editModal) closeEditModal();
});

// ===== Initial Render =====
renderTasks();