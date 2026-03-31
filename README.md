# Flask Todo Backend API

A RESTful API for managing todos built with Flask and SQLAlchemy.

## Features

- ✅ Full CRUD operations for todos
- ✅ Comprehensive error handling
- ✅ Input validation
- ✅ JSON responses with consistent structure
- ✅ CORS enabled for frontend integration
- ✅ SQLite database

## Installation

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Run the application:
```bash
python app.py
```

The API will be available at `http://localhost:5000`

## API Endpoints

### 1. Get All Todos
**GET** `/api/todos`

Returns a list of all todos ordered by creation date (newest first).

**Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "title": "Buy groceries",
      "description": "Milk, eggs, bread",
      "completed": false,
      "created_at": "2026-03-30T15:30:00.000000"
    }
  ],
  "count": 1
}
```

**Error Response (500):**
```json
{
  "success": false,
  "error": "Failed to retrieve todos",
  "message": "Error details"
}
```

---

### 2. Create a New Todo
**POST** `/api/todos`

Creates a new todo item.

**Request Body:**
```json
{
  "title": "Buy groceries",
  "description": "Milk, eggs, bread",
  "completed": false
}
```

**Required Fields:**
- `title` (string, max 200 characters, cannot be empty)

**Optional Fields:**
- `description` (string, default: "")
- `completed` (boolean, default: false)

**Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "title": "Buy groceries",
    "description": "Milk, eggs, bread",
    "completed": false,
    "created_at": "2026-03-30T15:30:00.000000"
  },
  "message": "Todo created successfully"
}
```

**Error Responses:**

*400 Bad Request - No data:*
```json
{
  "success": false,
  "error": "No data provided"
}
```

*400 Bad Request - Missing title:*
```json
{
  "success": false,
  "error": "Title is required and cannot be empty"
}
```

*400 Bad Request - Title too long:*
```json
{
  "success": false,
  "error": "Title must be 200 characters or less"
}
```

*500 Internal Server Error:*
```json
{
  "success": false,
  "error": "Failed to create todo",
  "message": "Error details"
}
```

---

### 3. Update a Todo
**PUT** `/api/todos/<id>`

Updates an existing todo. You can update any combination of fields.

**Request Body (all fields optional):**
```json
{
  "title": "Buy groceries and cook dinner",
  "description": "Updated description",
  "completed": true
}
```

**Validation:**
- `title`: If provided, cannot be empty and must be ≤200 characters
- `description`: If provided, will be trimmed
- `completed`: If provided, must be a boolean

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "title": "Buy groceries and cook dinner",
    "description": "Updated description",
    "completed": true,
    "created_at": "2026-03-30T15:30:00.000000"
  },
  "message": "Todo updated successfully"
}
```

**Error Responses:**

*404 Not Found:*
```json
{
  "success": false,
  "error": "Todo not found",
  "message": "Todo with id 999 does not exist"
}
```

*400 Bad Request - No data:*
```json
{
  "success": false,
  "error": "No data provided"
}
```

*400 Bad Request - Empty title:*
```json
{
  "success": false,
  "error": "Title cannot be empty"
}
```

*400 Bad Request - Invalid completed value:*
```json
{
  "success": false,
  "error": "Completed must be a boolean value"
}
```

*500 Internal Server Error:*
```json
{
  "success": false,
  "error": "Failed to update todo",
  "message": "Error details"
}
```

---

### 4. Delete a Todo
**DELETE** `/api/todos/<id>`

Deletes a todo by ID.

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Todo deleted successfully"
}
```

**Error Responses:**

*404 Not Found:*
```json
{
  "success": false,
  "error": "Todo not found",
  "message": "Todo with id 999 does not exist"
}
```

*500 Internal Server Error:*
```json
{
  "success": false,
  "error": "Failed to delete todo",
  "message": "Error details"
}
```

---

### 5. Health Check
**GET** `/api/health`

Check if the API is running.

**Response (200 OK):**
```json
{
  "success": true,
  "status": "healthy",
  "message": "API is running"
}
```

---

## Global Error Handlers

The API includes global error handlers for common HTTP errors:

### 404 Not Found
```json
{
  "success": false,
  "error": "Resource not found",
  "message": "Error details"
}
```

### 405 Method Not Allowed
```json
{
  "success": false,
  "error": "Method not allowed",
  "message": "Error details"
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "error": "Internal server error",
  "message": "Error details"
}
```

---

## Response Structure

All API responses follow a consistent structure:

**Success Response:**
```json
{
  "success": true,
  "data": { ... },      // For single items
  "message": "..."      // Optional success message
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "Error type",
  "message": "Detailed error message"
}
```

---

## Example Usage

### Using cURL

**Get all todos:**
```bash
curl http://localhost:5000/api/todos
```

**Create a todo:**
```bash
curl -X POST http://localhost:5000/api/todos \
  -H "Content-Type: application/json" \
  -d '{"title":"Buy groceries","description":"Milk, eggs, bread"}'
```

**Update a todo:**
```bash
curl -X PUT http://localhost:5000/api/todos/1 \
  -H "Content-Type: application/json" \
  -d '{"completed":true}'
```

**Delete a todo:**
```bash
curl -X DELETE http://localhost:5000/api/todos/1
```

### Using JavaScript (Fetch API)

**Get all todos:**
```javascript
fetch('http://localhost:5000/api/todos')
  .then(response => response.json())
  .then(data => console.log(data));
```

**Create a todo:**
```javascript
fetch('http://localhost:5000/api/todos', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    title: 'Buy groceries',
    description: 'Milk, eggs, bread'
  })
})
  .then(response => response.json())
  .then(data => console.log(data));
```

**Update a todo:**
```javascript
fetch('http://localhost:5000/api/todos/1', {
  method: 'PUT',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    completed: true
  })
})
  .then(response => response.json())
  .then(data => console.log(data));
```

**Delete a todo:**
```javascript
fetch('http://localhost:5000/api/todos/1', {
  method: 'DELETE'
})
  .then(response => response.json())
  .then(data => console.log(data));
```

---

## Database

The application uses SQLite with the following schema:

**Todo Table:**
- `id` (Integer, Primary Key)
- `title` (String, max 200 characters, required)
- `description` (Text, optional)
- `completed` (Boolean, default: false)
- `created_at` (DateTime, auto-generated)

The database file (`todos.db`) is automatically created when you first run the application.

---

## Development

The application runs in debug mode by default. For production, set `debug=False` in `app.py`.

**Configuration:**
- Host: `0.0.0.0` (accessible from network)
- Port: `5000`
- Database: SQLite (`todos.db`)

---

## Made with Bob