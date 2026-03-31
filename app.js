// ============================================================================
// CONFIGURATION SECTION
// ============================================================================
// This section defines the base URL for our backend API server.
// Think of this as the "address" where our Flask backend lives.
// All API requests will be sent to this URL + specific endpoints (like /todos)
// ============================================================================
const API_BASE_URL = 'http://localhost:5000/api';

// ============================================================================
// STATE MANAGEMENT SECTION
// ============================================================================
// In JavaScript, "state" refers to data that can change over time.
// We store our application's state in these variables:
//
// - todos: An array that holds all our todo items fetched from the backend
// - currentFilter: Tracks which filter is active ('all', 'active', or 'completed')
//
// Why use state? It allows us to keep the UI in sync with our data.
// When state changes, we re-render the UI to reflect those changes.
// ============================================================================
let todos = [];
let currentFilter = 'all';

// ===== DOM Elements =====
const elements = {
    todoTitle: document.getElementById('todoTitle'),
    todoDescription: document.getElementById('todoDescription'),
    addBtn: document.getElementById('addBtn'),
    todoList: document.getElementById('todoList'),
    emptyState: document.getElementById('emptyState'),
    loadingState: document.getElementById('loadingState'),
    errorMessage: document.getElementById('errorMessage'),
    errorText: document.getElementById('errorText'),
    closeError: document.getElementById('closeError'),
    totalTodos: document.getElementById('totalTodos'),
    activeTodos: document.getElementById('activeTodos'),
    completedTodos: document.getElementById('completedTodos'),
    filterBtns: document.querySelectorAll('.filter-btn')
};

// ============================================================================
// UTILITY FUNCTIONS SECTION
// ============================================================================
// These are helper functions that perform common tasks throughout the app.
// They don't directly interact with the API but support the user experience.
// ============================================================================

/**
 * PURPOSE: Display a loading spinner while data is being fetched
 *
 * WHY: Users need visual feedback when the app is communicating with the server.
 * Without this, the app would appear frozen during network requests.
 *
 * HOW IT WORKS:
 * 1. Shows the loading spinner by adding the 'show' CSS class
 * 2. Hides the todo list temporarily
 * 3. Hides the empty state message
 */
function showLoading() {
    elements.loadingState.classList.add('show');
    elements.todoList.style.display = 'none';
    elements.emptyState.classList.remove('show');
}

/**
 * PURPOSE: Hide the loading spinner after data has been loaded
 *
 * WHY: Once data arrives, we need to remove the spinner and show the content.
 *
 * HOW IT WORKS:
 * 1. Removes the 'show' class from the loading spinner
 * 2. Makes the todo list visible again
 */
function hideLoading() {
    elements.loadingState.classList.remove('show');
    elements.todoList.style.display = 'flex';
}

/**
 * PURPOSE: Display error messages to the user
 *
 * WHY: When something goes wrong (network error, server error, validation error),
 * users need to know what happened in a friendly, non-technical way.
 *
 * HOW IT WORKS:
 * 1. Sets the error message text
 * 2. Shows the error banner by adding the 'show' class
 * 3. Automatically hides the error after 5 seconds using setTimeout
 *
 * PARAMETERS:
 * @param {string} message - The error message to display to the user
 */
function showError(message) {
    elements.errorText.textContent = message;
    elements.errorMessage.classList.add('show');
    // Auto-hide after 5 seconds (5000 milliseconds)
    setTimeout(() => {
        hideError();
    }, 5000);
}

/**
 * PURPOSE: Hide the error message banner
 *
 * WHY: After the user has seen the error, we need to clear it from the screen.
 * This can be triggered automatically (after 5 seconds) or manually (clicking X).
 */
function hideError() {
    elements.errorMessage.classList.remove('show');
}

/**
 * PURPOSE: Convert a date string into a human-readable relative time
 *
 * WHY: Dates like "2026-03-31T08:57:28" are hard to read. Users prefer
 * "2 hours ago" or "Yesterday" - it's more intuitive and friendly.
 *
 * HOW IT WORKS:
 * 1. Converts the date string to a Date object
 * 2. Calculates the time difference between now and the todo creation time
 * 3. Returns different formats based on how long ago it was:
 *    - "Just now" or "X minutes ago" (if less than 1 hour)
 *    - "X hours ago" (if less than 1 day)
 *    - "Yesterday" (if exactly 1 day ago)
 *    - "X days ago" (if less than 1 week)
 *    - Actual date like "Mar 31" (if more than 1 week)
 *
 * PARAMETERS:
 * @param {string} dateString - ISO format date string from the backend
 * @returns {string} Human-readable relative time
 */
function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
        const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
        if (diffHours === 0) {
            const diffMinutes = Math.floor(diffTime / (1000 * 60));
            return diffMinutes <= 1 ? 'Just now' : `${diffMinutes} minutes ago`;
        }
        return diffHours === 1 ? '1 hour ago' : `${diffHours} hours ago`;
    } else if (diffDays === 1) {
        return 'Yesterday';
    } else if (diffDays < 7) {
        return `${diffDays} days ago`;
    } else {
        return date.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric', 
            year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined 
        });
    }
}

/**
 * PURPOSE: Update the statistics counters at the top of the page
 *
 * WHY: Users want to see at a glance how many tasks they have total,
 * how many are active (not completed), and how many are completed.
 *
 * HOW IT WORKS:
 * 1. Counts total todos in the array
 * 2. Filters and counts completed todos (where completed === true)
 * 3. Calculates active todos (total - completed)
 * 4. Updates the DOM elements with these numbers
 *
 * WHEN CALLED: After any operation that changes todos (fetch, create, update, delete)
 */
function updateStats() {
    const total = todos.length;
    const completed = todos.filter(todo => todo.completed).length;
    const active = total - completed;
    
    elements.totalTodos.textContent = total;
    elements.activeTodos.textContent = active;
    elements.completedTodos.textContent = completed;
}

/**
 * PURPOSE: Filter the todos array based on the current filter selection
 *
 * WHY: Users want to view different subsets of their todos:
 * - All todos (default)
 * - Only active (incomplete) todos
 * - Only completed todos
 *
 * HOW IT WORKS:
 * Uses a switch statement to check currentFilter and returns:
 * - 'active': Only todos where completed === false
 * - 'completed': Only todos where completed === true
 * - 'all' (default): All todos without filtering
 *
 * RETURNS: {Array} Filtered array of todo objects
 */
function getFilteredTodos() {
    switch (currentFilter) {
        case 'active':
            return todos.filter(todo => !todo.completed);
        case 'completed':
            return todos.filter(todo => todo.completed);
        default:
            return todos;
    }
}

// ============================================================================
// API FUNCTIONS SECTION
// ============================================================================
// These functions handle all communication with the Flask backend server.
// They use the Fetch API to make HTTP requests and handle responses.
//
// KEY CONCEPTS:
//
// 1. ASYNC/AWAIT:
//    - Network requests take time (they're "asynchronous")
//    - 'async' marks a function as asynchronous
//    - 'await' pauses execution until a promise resolves
//    - This makes asynchronous code look and behave like synchronous code
//    - Without async/await, we'd need complex callback chains or .then() chains
//
// 2. FETCH API:
//    - Modern JavaScript API for making HTTP requests
//    - Returns a Promise that resolves to a Response object
//    - We use await to wait for the response before continuing
//
// 3. ERROR HANDLING:
//    - try/catch blocks catch errors that occur during async operations
//    - Network errors, server errors, and thrown errors are all caught
//    - We display user-friendly error messages instead of crashing
//
// 4. HTTP METHODS:
//    - GET: Retrieve data (read)
//    - POST: Create new data
//    - PUT: Update existing data
//    - DELETE: Remove data
// ============================================================================

/**
 * PURPOSE: Fetch all todos from the backend server
 *
 * WHY ASYNC/AWAIT:
 * Network requests are asynchronous - they take time to complete.
 * Using async/await allows us to write code that waits for the response
 * without blocking the entire application. It's like saying:
 * "Go fetch the data, and when it arrives, continue with the next line."
 *
 * HOW THE API CALL WORKS:
 * 1. Show loading spinner (user feedback)
 * 2. Send GET request to http://localhost:5000/api/todos
 * 3. Wait for response using 'await' (pauses here until response arrives)
 * 4. Check if response is OK (status 200-299)
 * 5. Parse JSON response body using await response.json()
 * 6. Update local state with the fetched todos
 * 7. Re-render the UI and update statistics
 * 8. Hide loading spinner
 *
 * ERROR HANDLING:
 * The try/catch block catches any errors that occur:
 * - Network failures (server offline, no internet)
 * - HTTP errors (404, 500, etc.)
 * - JSON parsing errors
 * If an error occurs, we log it and show a user-friendly message.
 *
 * RETURNS: Nothing (void), but updates the global 'todos' state
 */
async function fetchTodos() {
    try {
        // Step 1: Show loading indicator for better UX
        showLoading();
        
        // Step 2: Make GET request to fetch all todos
        // 'await' pauses execution until the fetch completes
        const response = await fetch(`${API_BASE_URL}/todos`);
        
        // Step 3: Check if the HTTP response was successful
        // response.ok is true for status codes 200-299
        if (!response.ok) {
            throw new Error('Failed to fetch todos');
        }
        
        // Step 4: Parse the JSON response body
        // This is also asynchronous, so we use 'await'
        const data = await response.json();
        
        // Step 5: Update our local state with the fetched data
        // The backend returns: { success: true, data: [...todos] }
        todos = data.data || [];
        
        // Step 6: Update the UI to show the new todos
        renderTodos();
        updateStats();
        
        // Step 7: Hide loading indicator
        hideLoading();
    } catch (error) {
        // ERROR HANDLING: If anything goes wrong, we end up here
        console.error('Error fetching todos:', error);
        showError('Failed to load tasks. Please check if the backend server is running.');
        hideLoading();
    }
}

/**
 * PURPOSE: Create a new todo item on the backend server
 *
 * WHY ASYNC/AWAIT:
 * Creating a todo requires sending data to the server and waiting for
 * confirmation. async/await makes this sequential process easy to read:
 * "Send the data, wait for response, then update the UI."
 *
 * HOW THE API CALL WORKS:
 * 1. Send POST request to http://localhost:5000/api/todos
 * 2. Include headers to tell server we're sending JSON
 * 3. Convert JavaScript object to JSON string for the request body
 * 4. Wait for server to create the todo and respond
 * 5. Parse the response to get the newly created todo (with ID and timestamp)
 * 6. Add the new todo to the beginning of our local array
 * 7. Update the UI and clear the input fields
 *
 * ERROR HANDLING:
 * - Catches network errors, server errors, and validation errors
 * - Displays user-friendly error messages
 * - Re-throws the error so calling code knows it failed
 *
 * PARAMETERS:
 * @param {string} title - The todo title (required)
 * @param {string} description - The todo description (optional)
 * @returns {Promise<Object>} The newly created todo object from the server
 */
async function createTodo(title, description) {
    try {
        // Step 1: Make POST request with todo data
        // POST is used for creating new resources
        const response = await fetch(`${API_BASE_URL}/todos`, {
            method: 'POST',
            
            // Headers tell the server what format we're sending
            headers: {
                'Content-Type': 'application/json'  // We're sending JSON
            },
            
            // Body contains the actual data
            // JSON.stringify converts JavaScript object to JSON string
            body: JSON.stringify({
                title: title.trim(),           // Remove extra whitespace
                description: description.trim(),
                completed: false               // New todos start incomplete
            })
        });
        
        // Step 2: Parse the response
        const data = await response.json();
        
        // Step 3: Check for errors
        // Even if fetch succeeds, the server might return an error status
        if (!response.ok) {
            throw new Error(data.error || 'Failed to create todo');
        }
        
        // Step 4: Add new todo to the beginning of our array
        // unshift() adds to the start, so new todos appear at the top
        todos.unshift(data.data);
        
        // Step 5: Update the UI
        renderTodos();
        updateStats();
        
        // Step 6: Clear input fields and refocus for next entry
        elements.todoTitle.value = '';
        elements.todoDescription.value = '';
        elements.todoTitle.focus();
        
        // Step 7: Return the created todo (useful for the caller)
        return data.data;
    } catch (error) {
        // ERROR HANDLING: Log error and show user-friendly message
        console.error('Error creating todo:', error);
        showError(error.message || 'Failed to create task');
        throw error;  // Re-throw so caller knows it failed
    }
}

/**
 * PURPOSE: Update an existing todo item on the backend server
 *
 * WHY ASYNC/AWAIT:
 * Updating requires sending changes to the server and waiting for
 * confirmation that the update was successful. async/await makes this
 * clear and easy to follow.
 *
 * HOW THE API CALL WORKS:
 * 1. Send PUT request to http://localhost:5000/api/todos/{id}
 * 2. Include the todo ID in the URL to specify which todo to update
 * 3. Send only the fields that need updating (partial update)
 * 4. Wait for server to update the database and respond
 * 5. Find the todo in our local array and replace it with updated version
 * 6. Re-render the UI to show the changes
 *
 * ERROR HANDLING:
 * - Catches errors if the todo doesn't exist (404)
 * - Catches validation errors from the server
 * - Catches network errors
 * - Shows user-friendly error messages
 *
 * PARAMETERS:
 * @param {number} id - The ID of the todo to update
 * @param {Object} updates - Object containing fields to update (e.g., {completed: true})
 * @returns {Promise<Object>} The updated todo object from the server
 */
async function updateTodo(id, updates) {
    try {
        // Step 1: Make PUT request with updated data
        // PUT is used for updating existing resources
        // The ID in the URL tells the server which todo to update
        const response = await fetch(`${API_BASE_URL}/todos/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            // Only send the fields that are changing
            body: JSON.stringify(updates)
        });
        
        // Step 2: Parse the response
        const data = await response.json();
        
        // Step 3: Check for errors
        if (!response.ok) {
            throw new Error(data.error || 'Failed to update todo');
        }
        
        // Step 4: Update our local state
        // Find the todo in our array by ID
        const index = todos.findIndex(todo => todo.id === id);
        if (index !== -1) {
            // Replace the old todo with the updated one from the server
            todos[index] = data.data;
            
            // Update the UI to reflect changes
            renderTodos();
            updateStats();
        }
        
        // Step 5: Return the updated todo
        return data.data;
    } catch (error) {
        // ERROR HANDLING: Log and display error
        console.error('Error updating todo:', error);
        showError(error.message || 'Failed to update task');
        throw error;
    }
}

/**
 * PURPOSE: Delete a todo item from the backend server
 *
 * WHY ASYNC/AWAIT:
 * Deletion requires confirming with the server that the todo was
 * successfully removed from the database. async/await lets us wait
 * for this confirmation before updating our UI.
 *
 * HOW THE API CALL WORKS:
 * 1. Send DELETE request to http://localhost:5000/api/todos/{id}
 * 2. The ID in the URL specifies which todo to delete
 * 3. Wait for server to delete from database and confirm
 * 4. Remove the todo from our local array
 * 5. Update the UI to remove the deleted item
 *
 * ERROR HANDLING:
 * - Catches errors if the todo doesn't exist (404)
 * - Catches network errors
 * - Shows user-friendly error messages
 *
 * PARAMETERS:
 * @param {number} id - The ID of the todo to delete
 * @returns {Promise<boolean>} True if deletion was successful
 */
async function deleteTodo(id) {
    try {
        // Step 1: Make DELETE request
        // DELETE is used for removing resources
        // No body needed - the ID in the URL is sufficient
        const response = await fetch(`${API_BASE_URL}/todos/${id}`, {
            method: 'DELETE'
        });
        
        // Step 2: Parse the response
        const data = await response.json();
        
        // Step 3: Check for errors
        if (!response.ok) {
            throw new Error(data.error || 'Failed to delete todo');
        }
        
        // Step 4: Remove from local state
        // filter() creates a new array excluding the deleted todo
        todos = todos.filter(todo => todo.id !== id);
        
        // Step 5: Update the UI
        renderTodos();
        updateStats();
        
        return true;
    } catch (error) {
        // ERROR HANDLING: Log and display error
        console.error('Error deleting todo:', error);
        showError(error.message || 'Failed to delete task');
        throw error;
    }
}

/**
 * PURPOSE: Toggle a todo's completion status (complete ↔ incomplete)
 *
 * WHY ASYNC/AWAIT:
 * This function calls updateTodo(), which is async. We need to await
 * the update to complete before the function finishes.
 *
 * HOW IT WORKS:
 * 1. Find the todo in our local array
 * 2. Call updateTodo() with the opposite completion status
 * 3. updateTodo() handles the API call and UI update
 *
 * PARAMETERS:
 * @param {number} id - The ID of the todo to toggle
 */
async function toggleTodoComplete(id) {
    // Find the todo in our local array
    const todo = todos.find(t => t.id === id);
    if (todo) {
        // Toggle the completed status and update via API
        // !todo.completed flips true to false or false to true
        await updateTodo(id, { completed: !todo.completed });
    }
}

// ============================================================================
// RENDER FUNCTIONS SECTION
// ============================================================================
// These functions handle creating and updating the visual representation
// of our data (the DOM - Document Object Model).
//
// KEY CONCEPT - THE DOM:
// The DOM is the browser's representation of the HTML page as a tree of objects.
// JavaScript can manipulate the DOM to dynamically update what users see
// without reloading the page. This is the foundation of modern web apps.
//
// RENDERING PATTERN:
// 1. Take data (JavaScript objects)
// 2. Convert to HTML elements
// 3. Insert into the page
// 4. Browser displays the updated content
// ============================================================================

/**
 * PURPOSE: Create a DOM element for a single todo item
 *
 * WHY: We need to convert our todo data (JavaScript object) into
 * visible HTML that users can see and interact with.
 *
 * HOW IT WORKS:
 * 1. Create a new div element
 * 2. Add CSS classes for styling
 * 3. Set innerHTML with the todo's data
 * 4. Include buttons for user interactions
 * 5. Return the complete element ready to be added to the page
 *
 * SECURITY NOTE:
 * We use escapeHtml() to prevent XSS (Cross-Site Scripting) attacks.
 * This ensures user input is displayed as text, not executed as code.
 *
 * PARAMETERS:
 * @param {Object} todo - Todo object with id, title, description, completed, created_at
 * @returns {HTMLElement} A complete DOM element representing the todo
 */
function createTodoElement(todo) {
    const todoItem = document.createElement('div');
    todoItem.className = `todo-item ${todo.completed ? 'completed' : ''}`;
    todoItem.dataset.id = todo.id;
    
    todoItem.innerHTML = `
        <div class="todo-header">
            <div class="todo-checkbox ${todo.completed ? 'checked' : ''}" 
                 onclick="handleToggleComplete(${todo.id})">
            </div>
            <div class="todo-content">
                <div class="todo-title">${escapeHtml(todo.title)}</div>
                ${todo.description ? `<div class="todo-description">${escapeHtml(todo.description)}</div>` : ''}
                <div class="todo-meta">
                    <span class="todo-date">
                        <span>🕒</span>
                        <span>${formatDate(todo.created_at)}</span>
                    </span>
                </div>
            </div>
        </div>
        <div class="todo-actions">
            ${!todo.completed ? `
                <button class="action-btn btn-complete" onclick="handleToggleComplete(${todo.id})">
                    ✓ Complete
                </button>
            ` : `
                <button class="action-btn btn-complete" onclick="handleToggleComplete(${todo.id})">
                    ↺ Undo
                </button>
            `}
            <button class="action-btn btn-delete" onclick="handleDelete(${todo.id})">
                🗑️ Delete
            </button>
        </div>
    `;
    
    return todoItem;
}

/**
 * PURPOSE: Escape HTML special characters to prevent XSS attacks
 *
 * WHY: If a user enters "<script>alert('hack')</script>" as a todo title,
 * we don't want it to execute as JavaScript. We want to display it as text.
 *
 * HOW IT WORKS:
 * 1. Create a temporary div element
 * 2. Set its textContent (which automatically escapes HTML)
 * 3. Read back the innerHTML (which contains the escaped version)
 * 4. Characters like < become < and > become >
 *
 * SECURITY: This is a critical security function that prevents malicious
 * code injection through user input.
 *
 * PARAMETERS:
 * @param {string} text - Raw text that might contain HTML characters
 * @returns {string} HTML-safe text with special characters escaped
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * PURPOSE: Render all todos to the page based on current filter
 *
 * WHY: This is the main function that updates what users see.
 * It's called whenever todos change (after fetch, create, update, delete).
 *
 * HOW IT WORKS:
 * 1. Get filtered todos based on current filter (all/active/completed)
 * 2. Clear the existing todo list in the DOM
 * 3. If no todos match the filter, show empty state message
 * 4. Otherwise, create a DOM element for each todo and add to the page
 *
 * WHEN CALLED:
 * - After fetching todos from the server
 * - After creating a new todo
 * - After updating a todo
 * - After deleting a todo
 * - After changing the filter
 */
function renderTodos() {
    const filteredTodos = getFilteredTodos();
    
    elements.todoList.innerHTML = '';
    
    if (filteredTodos.length === 0) {
        elements.emptyState.classList.add('show');
        elements.todoList.style.display = 'none';
    } else {
        elements.emptyState.classList.remove('show');
        elements.todoList.style.display = 'flex';
        
        filteredTodos.forEach(todo => {
            const todoElement = createTodoElement(todo);
            elements.todoList.appendChild(todoElement);
        });
    }
}

// ============================================================================
// EVENT HANDLERS SECTION
// ============================================================================
// Event handlers are functions that respond to user interactions like
// clicks, key presses, etc. They bridge the gap between user actions
// and our application logic.
//
// NAMING CONVENTION:
// We prefix handler functions with "handle" to make their purpose clear.
// Example: handleAddTodo, handleDelete, handleToggleComplete
//
// WHY ASYNC HANDLERS:
// Many handlers need to make API calls, which are asynchronous.
// Making the handler async allows us to use await inside it.
// ============================================================================

/**
 * PURPOSE: Handle the "Add Task" button click
 *
 * WHY ASYNC:
 * This handler calls createTodo(), which makes an API call.
 * We need to await the API call to complete before re-enabling the button.
 *
 * HOW IT WORKS:
 * 1. Get and validate user input (title is required)
 * 2. Disable the button to prevent double-clicks
 * 3. Call createTodo() to send data to the server
 * 4. Wait for the API call to complete
 * 5. Re-enable the button
 *
 * ERROR HANDLING:
 * - Validates input before making API call
 * - Shows error messages for validation failures
 * - Errors from createTodo() are already handled there
 * - Uses try/finally to ensure button is always re-enabled
 */
async function handleAddTodo() {
    const title = elements.todoTitle.value.trim();
    const description = elements.todoDescription.value.trim();
    
    if (!title) {
        showError('Please enter a task title');
        elements.todoTitle.focus();
        return;
    }
    
    if (title.length > 200) {
        showError('Title must be 200 characters or less');
        return;
    }
    
    try {
        elements.addBtn.disabled = true;
        elements.addBtn.textContent = 'Adding...';
        
        await createTodo(title, description);
    } catch (error) {
        // Error already handled in createTodo
    } finally {
        elements.addBtn.disabled = false;
        elements.addBtn.innerHTML = '<span class="btn-icon">+</span> Add Task';
    }
}

/**
 * PURPOSE: Handle clicking the complete/undo button on a todo
 *
 * WHY ASYNC:
 * Calls toggleTodoComplete(), which makes an API call to update the server.
 * We await the completion to ensure the operation finishes.
 *
 * HOW IT WORKS:
 * 1. Call toggleTodoComplete() with the todo's ID
 * 2. Wait for the API call to complete
 * 3. UI is automatically updated by toggleTodoComplete()
 *
 * ERROR HANDLING:
 * Errors are caught but not re-thrown because toggleTodoComplete()
 * already displays error messages to the user.
 *
 * PARAMETERS:
 * @param {number} id - The ID of the todo to toggle
 */
async function handleToggleComplete(id) {
    try {
        await toggleTodoComplete(id);
    } catch (error) {
        // Error already handled in toggleTodoComplete
    }
}

/**
 * PURPOSE: Handle clicking the delete button on a todo
 *
 * WHY ASYNC:
 * Calls deleteTodo(), which makes an API call to remove the todo from the server.
 * We await the deletion to ensure it completes.
 *
 * HOW IT WORKS:
 * 1. Find the todo to get its title for the confirmation message
 * 2. Show a confirmation dialog (prevents accidental deletions)
 * 3. If user confirms, call deleteTodo() to remove from server
 * 4. Wait for the API call to complete
 * 5. UI is automatically updated by deleteTodo()
 *
 * ERROR HANDLING:
 * Errors are caught but not re-thrown because deleteTodo()
 * already displays error messages to the user.
 *
 * PARAMETERS:
 * @param {number} id - The ID of the todo to delete
 */
async function handleDelete(id) {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;
    
    if (confirm(`Are you sure you want to delete "${todo.title}"?`)) {
        try {
            await deleteTodo(id);
        } catch (error) {
            // Error already handled in deleteTodo
        }
    }
}

/**
 * PURPOSE: Handle clicking a filter button (All/Active/Completed)
 *
 * WHY NOT ASYNC:
 * This function only updates local state and the UI.
 * No API calls are needed because we already have all the data.
 *
 * HOW IT WORKS:
 * 1. Update the currentFilter state variable
 * 2. Update button styles to show which filter is active
 * 3. Call renderTodos() to show only the filtered todos
 *
 * PARAMETERS:
 * @param {string} filter - The filter to apply ('all', 'active', or 'completed')
 */
function handleFilterChange(filter) {
    currentFilter = filter;
    
    // Update active filter button
    elements.filterBtns.forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.filter === filter) {
            btn.classList.add('active');
        }
    });
    
    renderTodos();
}

// ===== Event Listeners =====
elements.addBtn.addEventListener('click', handleAddTodo);

elements.todoTitle.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        handleAddTodo();
    }
});

elements.closeError.addEventListener('click', hideError);

elements.filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        handleFilterChange(btn.dataset.filter);
    });
});

// Make handlers global for inline onclick
window.handleToggleComplete = handleToggleComplete;
window.handleDelete = handleDelete;

// ============================================================================
// HEALTH CHECK SECTION
// ============================================================================
// Before trying to load todos, we check if the backend server is running.
// This provides better error messages and prevents confusing failures.
// ============================================================================

/**
 * PURPOSE: Check if the backend API server is running and healthy
 *
 * WHY ASYNC:
 * Makes an API call to the /health endpoint, which requires waiting
 * for the server's response.
 *
 * HOW IT WORKS:
 * 1. Send GET request to http://localhost:5000/api/health
 * 2. Wait for response
 * 3. Check if response indicates the server is healthy
 * 4. Return true if healthy, false otherwise
 *
 * ERROR HANDLING:
 * If the request fails (server offline, network error), we catch the error
 * and show a helpful message telling the user to start the backend server.
 *
 * WHY THIS IS IMPORTANT:
 * Without this check, users would see generic "failed to fetch" errors.
 * With it, they get a clear message: "Start the backend server."
 *
 * RETURNS: {Promise<boolean>} True if API is healthy, false otherwise
 */
async function checkAPIHealth() {
    try {
        // Make a simple GET request to the health endpoint
        const response = await fetch(`${API_BASE_URL}/health`);
        const data = await response.json();
        
        // Check if the response indicates the server is healthy
        if (data.success && data.status === 'healthy') {
            console.log('✅ API is healthy and running');
            return true;
        }
        return false;
    } catch (error) {
        // If we can't reach the server at all, show a helpful error
        console.error('❌ API health check failed:', error);
        showError('Cannot connect to backend server. Please make sure it is running on http://localhost:5000');
        return false;
    }
}

// ============================================================================
// INITIALIZATION SECTION
// ============================================================================
// This is where the application starts. When the page loads, we initialize
// the app by checking the backend and loading todos.
// ============================================================================

/**
 * PURPOSE: Initialize the application when the page loads
 *
 * WHY ASYNC:
 * Initialization involves multiple async operations:
 * 1. Checking if the backend is running (API call)
 * 2. Fetching todos from the backend (API call)
 * We need to await these operations to complete in sequence.
 *
 * HOW IT WORKS:
 * 1. Log that initialization is starting
 * 2. Check if the backend API is healthy
 * 3. If healthy, fetch all todos from the server
 * 4. If not healthy, show empty state with error message
 * 5. Log that initialization is complete
 *
 * WHY THIS ORDER:
 * We check health first to avoid making unnecessary requests to a
 * server that isn't running. This provides better error messages.
 */
async function init() {
    console.log('🚀 Initializing Todo App...');
    
    // Step 1: Check if the backend server is running
    const isHealthy = await checkAPIHealth();
    
    if (isHealthy) {
        // Step 2: If server is running, load all todos
        await fetchTodos();
    } else {
        // Step 3: If server is not running, show empty state
        hideLoading();
        elements.emptyState.classList.add('show');
    }
    
    console.log('✅ Todo App initialized');
}

// ============================================================================
// APPLICATION STARTUP
// ============================================================================
// This code runs immediately when the script loads.
// It waits for the DOM to be ready, then initializes the app.
//
// WHY CHECK document.readyState:
// If the script loads before the HTML is fully parsed, we need to wait.
// If the HTML is already parsed, we can initialize immediately.
// ============================================================================

// Check if the DOM is still loading
if (document.readyState === 'loading') {
    // DOM not ready yet, wait for it
    document.addEventListener('DOMContentLoaded', init);
} else {
    // DOM is already ready, initialize now
    init();
}

// Made with Bob
