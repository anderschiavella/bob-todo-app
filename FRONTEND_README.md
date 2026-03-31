# Todo App Frontend

A modern, responsive frontend for the Flask Todo Backend API built with vanilla JavaScript, HTML, and CSS.

## Features

✨ **Modern UI/UX**
- Clean, intuitive interface with gradient background
- Smooth animations and transitions
- Responsive design for mobile and desktop
- Real-time statistics dashboard

📱 **Responsive Design**
- Mobile-first approach
- Adapts to all screen sizes
- Touch-friendly interface

🎯 **Core Functionality**
- Create new todos with title and description
- Mark todos as complete/incomplete
- Delete todos with confirmation
- Filter todos (All, Active, Completed)
- Real-time task statistics
- Relative timestamps (e.g., "2 hours ago")

🔄 **API Integration**
- Full integration with Flask backend
- Error handling and user feedback
- Loading states
- Health check on startup

## Files

- **index.html** - Main HTML structure
- **styles.css** - Responsive CSS styling with modern design
- **app.js** - JavaScript for API interactions and UI logic

## Setup & Usage

### Prerequisites

1. **Backend Server Running**
   - The Flask backend must be running on `http://localhost:5000`
   - Start the backend with: `python app.py`

### Running the Frontend

1. **Option 1: Open Directly**
   - Simply open `index.html` in your web browser
   - Double-click the file or right-click → "Open with" → Browser

2. **Option 2: Use Live Server (Recommended)**
   - If using VS Code, install "Live Server" extension
   - Right-click `index.html` → "Open with Live Server"
   - This provides auto-reload on file changes

3. **Option 3: Simple HTTP Server**
   ```bash
   # Python 3
   python -m http.server 8000
   
   # Then open http://localhost:8000 in your browser
   ```

### Using the App

1. **Add a Task**
   - Enter a task title in the input field
   - Optionally add a description
   - Click "Add Task" or press Enter

2. **Complete a Task**
   - Click the checkbox next to a task
   - Or click the "Complete" button

3. **Delete a Task**
   - Click the "Delete" button
   - Confirm the deletion

4. **Filter Tasks**
   - Use the filter buttons to view:
     - All tasks
     - Active tasks only
     - Completed tasks only

5. **View Statistics**
   - See total, active, and completed task counts
   - Updates in real-time

## API Configuration

The frontend connects to the backend API at `http://localhost:5000/api` by default.

To change the API URL, edit the `API_BASE_URL` constant in `app.js`:

```javascript
const API_BASE_URL = 'http://localhost:5000/api';
```

## Features in Detail

### Input Validation
- Title is required (max 200 characters)
- Description is optional (max 500 characters)
- Whitespace is automatically trimmed
- Clear error messages for validation failures

### Error Handling
- Connection errors (backend not running)
- API errors (validation, server errors)
- User-friendly error messages
- Auto-dismiss after 5 seconds

### UI States
- **Loading State**: Shown while fetching data
- **Empty State**: Shown when no tasks exist
- **Error State**: Shown when API calls fail

### Accessibility
- Semantic HTML structure
- Keyboard navigation support
- ARIA labels where needed
- Reduced motion support for accessibility

### Performance
- Efficient DOM updates
- Minimal re-renders
- Optimized animations
- Print-friendly styles

## Browser Support

- ✅ Chrome (latest)
- ✅ Firefox (latest)
- ✅ Safari (latest)
- ✅ Edge (latest)
- ✅ Mobile browsers (iOS Safari, Chrome Mobile)

## Customization

### Colors
Edit CSS variables in `styles.css`:

```css
:root {
    --primary-color: #6366f1;
    --success-color: #10b981;
    --danger-color: #ef4444;
    /* ... more variables */
}
```

### API Endpoints
The app uses these endpoints:
- `GET /api/health` - Health check
- `GET /api/todos` - Get all todos
- `POST /api/todos` - Create todo
- `PUT /api/todos/:id` - Update todo
- `DELETE /api/todos/:id` - Delete todo

## Troubleshooting

### "Cannot connect to backend server" error
- Ensure Flask backend is running on port 5000
- Check that CORS is enabled in the backend
- Verify the API_BASE_URL in app.js

### Tasks not loading
- Check browser console for errors (F12)
- Verify backend is accessible at http://localhost:5000/api/health
- Check network tab in browser dev tools

### Styling issues
- Clear browser cache
- Ensure styles.css is in the same directory as index.html
- Check browser console for CSS loading errors

## Development

### Project Structure
```
flask-todo-backend/
├── app.py              # Flask backend
├── models.py           # Database models
├── database.py         # Database config
├── requirements.txt    # Python dependencies
├── index.html          # Frontend HTML
├── styles.css          # Frontend CSS
├── app.js              # Frontend JavaScript
└── README.md           # Backend documentation
```

### Making Changes

1. **HTML Changes**: Edit `index.html`
2. **Styling Changes**: Edit `styles.css`
3. **Logic Changes**: Edit `app.js`
4. **Refresh browser** to see changes (or use Live Server for auto-reload)

## Future Enhancements

Potential features to add:
- [ ] Edit todo functionality
- [ ] Drag and drop reordering
- [ ] Due dates and reminders
- [ ] Categories/tags
- [ ] Search functionality
- [ ] Dark mode toggle
- [ ] Export/import todos
- [ ] Keyboard shortcuts
- [ ] Undo/redo actions
- [ ] Bulk operations

## Credits

Built with:
- Vanilla JavaScript (ES6+)
- CSS3 with CSS Variables
- HTML5
- Flask Backend API

---

**Made with ❤️ using Flask & Vanilla JavaScript**