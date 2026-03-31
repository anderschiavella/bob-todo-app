import unittest
import json
from datetime import datetime
from app import app
from database import db
from models import Todo


class TodoAPITestCase(unittest.TestCase):
    """Test cases for Todo API endpoints."""
    
    def setUp(self):
        """Set up test client and in-memory database before each test."""
        app.config['TESTING'] = True
        app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
        app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
        
        self.app = app
        self.client = app.test_client()
        
        with app.app_context():
            db.create_all()
    
    def tearDown(self):
        """Clean up database after each test."""
        with app.app_context():
            db.session.remove()
            db.drop_all()
    
    def create_sample_todo(self, title="Test Todo", description="Test Description", completed=False):
        """Helper method to create a sample todo."""
        with app.app_context():
            todo = Todo(title=title, description=description, completed=completed)
            db.session.add(todo)
            db.session.commit()
            return todo.id
    
    # Health Check Tests
    def test_health_check(self):
        """Test health check endpoint returns 200."""
        response = self.client.get('/api/health')
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 200)
        self.assertTrue(data['success'])
        self.assertEqual(data['status'], 'healthy')
        self.assertEqual(data['message'], 'API is running')
    
    # GET /api/todos Tests
    def test_get_todos_empty(self):
        """Test getting todos when database is empty."""
        response = self.client.get('/api/todos')
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 200)
        self.assertTrue(data['success'])
        self.assertEqual(data['count'], 0)
        self.assertEqual(len(data['data']), 0)
    
    def test_get_todos_with_data(self):
        """Test getting todos when database has data."""
        # Create sample todos
        self.create_sample_todo("Todo 1", "Description 1", False)
        self.create_sample_todo("Todo 2", "Description 2", True)
        self.create_sample_todo("Todo 3", "Description 3", False)
        
        response = self.client.get('/api/todos')
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 200)
        self.assertTrue(data['success'])
        self.assertEqual(data['count'], 3)
        self.assertEqual(len(data['data']), 3)
        
        # Verify todos are ordered by created_at desc (most recent first)
        self.assertEqual(data['data'][0]['title'], 'Todo 3')
        self.assertEqual(data['data'][1]['title'], 'Todo 2')
        self.assertEqual(data['data'][2]['title'], 'Todo 1')
    
    def test_get_todos_structure(self):
        """Test that returned todos have correct structure."""
        self.create_sample_todo("Test Todo", "Test Description", True)
        
        response = self.client.get('/api/todos')
        data = json.loads(response.data)
        
        todo = data['data'][0]
        self.assertIn('id', todo)
        self.assertIn('title', todo)
        self.assertIn('description', todo)
        self.assertIn('completed', todo)
        self.assertIn('created_at', todo)
        
        self.assertEqual(todo['title'], 'Test Todo')
        self.assertEqual(todo['description'], 'Test Description')
        self.assertTrue(todo['completed'])
    
    # GET /api/todos/<id> Tests
    def test_get_todo_by_id_success(self):
        """Test getting a specific todo by ID."""
        todo_id = self.create_sample_todo("Specific Todo", "Specific Description", False)
        
        response = self.client.get(f'/api/todos/{todo_id}')
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 200)
        self.assertEqual(data['id'], todo_id)
        self.assertEqual(data['title'], 'Specific Todo')
        self.assertEqual(data['description'], 'Specific Description')
        self.assertFalse(data['completed'])
    
    def test_get_todo_by_id_not_found(self):
        """Test getting a non-existent todo returns 404."""
        response = self.client.get('/api/todos/9999')
        
        self.assertEqual(response.status_code, 404)
    
    # POST /api/todos Tests
    def test_create_todo_success(self):
        """Test creating a new todo successfully."""
        todo_data = {
            'title': 'New Todo',
            'description': 'New Description',
            'completed': False
        }
        
        response = self.client.post(
            '/api/todos',
            data=json.dumps(todo_data),
            content_type='application/json'
        )
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 201)
        self.assertTrue(data['success'])
        self.assertEqual(data['message'], 'Todo created successfully')
        self.assertEqual(data['data']['title'], 'New Todo')
        self.assertEqual(data['data']['description'], 'New Description')
        self.assertFalse(data['data']['completed'])
        self.assertIn('id', data['data'])
        self.assertIn('created_at', data['data'])
    
    def test_create_todo_minimal_data(self):
        """Test creating a todo with only required fields."""
        todo_data = {'title': 'Minimal Todo'}
        
        response = self.client.post(
            '/api/todos',
            data=json.dumps(todo_data),
            content_type='application/json'
        )
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 201)
        self.assertTrue(data['success'])
        self.assertEqual(data['data']['title'], 'Minimal Todo')
        self.assertEqual(data['data']['description'], '')
        self.assertFalse(data['data']['completed'])
    
    def test_create_todo_no_data(self):
        """Test creating a todo without data returns 400."""
        response = self.client.post(
            '/api/todos',
            data=json.dumps(None),
            content_type='application/json'
        )
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 400)
        self.assertFalse(data['success'])
        self.assertEqual(data['error'], 'No data provided')
    
    def test_create_todo_empty_title(self):
        """Test creating a todo with empty title returns 400."""
        todo_data = {'title': ''}
        
        response = self.client.post(
            '/api/todos',
            data=json.dumps(todo_data),
            content_type='application/json'
        )
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 400)
        self.assertFalse(data['success'])
        self.assertEqual(data['error'], 'Title is required and cannot be empty')
    
    def test_create_todo_whitespace_title(self):
        """Test creating a todo with whitespace-only title returns 400."""
        todo_data = {'title': '   '}
        
        response = self.client.post(
            '/api/todos',
            data=json.dumps(todo_data),
            content_type='application/json'
        )
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 400)
        self.assertFalse(data['success'])
        self.assertEqual(data['error'], 'Title is required and cannot be empty')
    
    def test_create_todo_no_title(self):
        """Test creating a todo without title returns 400."""
        todo_data = {'description': 'No title'}
        
        response = self.client.post(
            '/api/todos',
            data=json.dumps(todo_data),
            content_type='application/json'
        )
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 400)
        self.assertFalse(data['success'])
        self.assertEqual(data['error'], 'Title is required and cannot be empty')
    
    def test_create_todo_title_too_long(self):
        """Test creating a todo with title exceeding 200 characters returns 400."""
        todo_data = {'title': 'x' * 201}
        
        response = self.client.post(
            '/api/todos',
            data=json.dumps(todo_data),
            content_type='application/json'
        )
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 400)
        self.assertFalse(data['success'])
        self.assertEqual(data['error'], 'Title must be 200 characters or less')
    
    def test_create_todo_title_exactly_200_chars(self):
        """Test creating a todo with title exactly 200 characters succeeds."""
        todo_data = {'title': 'x' * 200}
        
        response = self.client.post(
            '/api/todos',
            data=json.dumps(todo_data),
            content_type='application/json'
        )
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 201)
        self.assertTrue(data['success'])
        self.assertEqual(len(data['data']['title']), 200)
    
    def test_create_todo_strips_whitespace(self):
        """Test that title and description are stripped of whitespace."""
        todo_data = {
            'title': '  Trimmed Title  ',
            'description': '  Trimmed Description  '
        }
        
        response = self.client.post(
            '/api/todos',
            data=json.dumps(todo_data),
            content_type='application/json'
        )
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 201)
        self.assertEqual(data['data']['title'], 'Trimmed Title')
        self.assertEqual(data['data']['description'], 'Trimmed Description')
    
    def test_create_todo_with_completed_true(self):
        """Test creating a todo with completed=True."""
        todo_data = {
            'title': 'Completed Todo',
            'completed': True
        }
        
        response = self.client.post(
            '/api/todos',
            data=json.dumps(todo_data),
            content_type='application/json'
        )
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 201)
        self.assertTrue(data['data']['completed'])
    
    # PUT /api/todos/<id> Tests
    def test_update_todo_success(self):
        """Test updating a todo successfully."""
        todo_id = self.create_sample_todo("Original Title", "Original Description", False)
        
        update_data = {
            'title': 'Updated Title',
            'description': 'Updated Description',
            'completed': True
        }
        
        response = self.client.put(
            f'/api/todos/{todo_id}',
            data=json.dumps(update_data),
            content_type='application/json'
        )
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 200)
        self.assertTrue(data['success'])
        self.assertEqual(data['message'], 'Todo updated successfully')
        self.assertEqual(data['data']['title'], 'Updated Title')
        self.assertEqual(data['data']['description'], 'Updated Description')
        self.assertTrue(data['data']['completed'])
    
    def test_update_todo_partial_update(self):
        """Test updating only some fields of a todo."""
        todo_id = self.create_sample_todo("Original Title", "Original Description", False)
        
        update_data = {'completed': True}
        
        response = self.client.put(
            f'/api/todos/{todo_id}',
            data=json.dumps(update_data),
            content_type='application/json'
        )
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 200)
        self.assertTrue(data['success'])
        self.assertEqual(data['data']['title'], 'Original Title')
        self.assertEqual(data['data']['description'], 'Original Description')
        self.assertTrue(data['data']['completed'])
    
    def test_update_todo_not_found(self):
        """Test updating a non-existent todo returns 404."""
        update_data = {'title': 'Updated Title'}
        
        response = self.client.put(
            '/api/todos/9999',
            data=json.dumps(update_data),
            content_type='application/json'
        )
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 404)
        self.assertFalse(data['success'])
        self.assertEqual(data['error'], 'Todo not found')
    
    def test_update_todo_no_data(self):
        """Test updating a todo without data returns 400."""
        todo_id = self.create_sample_todo()
        
        response = self.client.put(
            f'/api/todos/{todo_id}',
            data=json.dumps(None),
            content_type='application/json'
        )
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 400)
        self.assertFalse(data['success'])
        self.assertEqual(data['error'], 'No data provided')
    
    def test_update_todo_empty_title(self):
        """Test updating a todo with empty title returns 400."""
        todo_id = self.create_sample_todo()
        
        update_data = {'title': ''}
        
        response = self.client.put(
            f'/api/todos/{todo_id}',
            data=json.dumps(update_data),
            content_type='application/json'
        )
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 400)
        self.assertFalse(data['success'])
        self.assertEqual(data['error'], 'Title cannot be empty')
    
    def test_update_todo_whitespace_title(self):
        """Test updating a todo with whitespace-only title returns 400."""
        todo_id = self.create_sample_todo()
        
        update_data = {'title': '   '}
        
        response = self.client.put(
            f'/api/todos/{todo_id}',
            data=json.dumps(update_data),
            content_type='application/json'
        )
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 400)
        self.assertFalse(data['success'])
        self.assertEqual(data['error'], 'Title cannot be empty')
    
    def test_update_todo_title_too_long(self):
        """Test updating a todo with title exceeding 200 characters returns 400."""
        todo_id = self.create_sample_todo()
        
        update_data = {'title': 'x' * 201}
        
        response = self.client.put(
            f'/api/todos/{todo_id}',
            data=json.dumps(update_data),
            content_type='application/json'
        )
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 400)
        self.assertFalse(data['success'])
        self.assertEqual(data['error'], 'Title must be 200 characters or less')
    
    def test_update_todo_invalid_completed_type(self):
        """Test updating a todo with non-boolean completed value returns 400."""
        todo_id = self.create_sample_todo()
        
        update_data = {'completed': 'not a boolean'}
        
        response = self.client.put(
            f'/api/todos/{todo_id}',
            data=json.dumps(update_data),
            content_type='application/json'
        )
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 400)
        self.assertFalse(data['success'])
        self.assertEqual(data['error'], 'Completed must be a boolean value')
    
    def test_update_todo_strips_whitespace(self):
        """Test that updated title and description are stripped of whitespace."""
        todo_id = self.create_sample_todo()
        
        update_data = {
            'title': '  Updated Title  ',
            'description': '  Updated Description  '
        }
        
        response = self.client.put(
            f'/api/todos/{todo_id}',
            data=json.dumps(update_data),
            content_type='application/json'
        )
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 200)
        self.assertEqual(data['data']['title'], 'Updated Title')
        self.assertEqual(data['data']['description'], 'Updated Description')
    
    def test_update_todo_empty_description(self):
        """Test updating a todo with empty description."""
        todo_id = self.create_sample_todo("Title", "Original Description")
        
        update_data = {'description': ''}
        
        response = self.client.put(
            f'/api/todos/{todo_id}',
            data=json.dumps(update_data),
            content_type='application/json'
        )
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 200)
        self.assertEqual(data['data']['description'], '')
    
    def test_update_todo_null_description(self):
        """Test updating a todo with null description."""
        todo_id = self.create_sample_todo("Title", "Original Description")
        
        update_data = {'description': None}
        
        response = self.client.put(
            f'/api/todos/{todo_id}',
            data=json.dumps(update_data),
            content_type='application/json'
        )
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 200)
        self.assertEqual(data['data']['description'], '')
    
    # DELETE /api/todos/<id> Tests
    def test_delete_todo_success(self):
        """Test deleting a todo successfully."""
        todo_id = self.create_sample_todo()
        
        response = self.client.delete(f'/api/todos/{todo_id}')
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 200)
        self.assertTrue(data['success'])
        self.assertEqual(data['message'], 'Todo deleted successfully')
        
        # Verify todo is actually deleted
        get_response = self.client.get(f'/api/todos/{todo_id}')
        self.assertEqual(get_response.status_code, 404)
    
    def test_delete_todo_not_found(self):
        """Test deleting a non-existent todo returns 404."""
        response = self.client.delete('/api/todos/9999')
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 404)
        self.assertFalse(data['success'])
        self.assertEqual(data['error'], 'Todo not found')
    
    def test_delete_todo_multiple_times(self):
        """Test deleting the same todo twice returns 404 on second attempt."""
        todo_id = self.create_sample_todo()
        
        # First delete should succeed
        response1 = self.client.delete(f'/api/todos/{todo_id}')
        self.assertEqual(response1.status_code, 200)
        
        # Second delete should fail
        response2 = self.client.delete(f'/api/todos/{todo_id}')
        self.assertEqual(response2.status_code, 404)
    
    # Error Handler Tests
    def test_404_error_handler(self):
        """Test 404 error handler for non-existent routes."""
        response = self.client.get('/api/nonexistent')
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 404)
        self.assertFalse(data['success'])
        self.assertEqual(data['error'], 'Resource not found')
    
    def test_405_error_handler(self):
        """Test 405 error handler for wrong HTTP methods."""
        response = self.client.patch('/api/todos')
        data = json.loads(response.data)
        
        self.assertEqual(response.status_code, 405)
        self.assertFalse(data['success'])
        self.assertEqual(data['error'], 'Method not allowed')
    
    # Integration Tests
    def test_full_crud_workflow(self):
        """Test complete CRUD workflow."""
        # Create
        create_data = {'title': 'Workflow Todo', 'description': 'Test workflow'}
        create_response = self.client.post(
            '/api/todos',
            data=json.dumps(create_data),
            content_type='application/json'
        )
        self.assertEqual(create_response.status_code, 201)
        todo_id = json.loads(create_response.data)['data']['id']
        
        # Read (single)
        get_response = self.client.get(f'/api/todos/{todo_id}')
        self.assertEqual(get_response.status_code, 200)
        
        # Read (all)
        list_response = self.client.get('/api/todos')
        self.assertEqual(list_response.status_code, 200)
        self.assertEqual(json.loads(list_response.data)['count'], 1)
        
        # Update
        update_data = {'completed': True}
        update_response = self.client.put(
            f'/api/todos/{todo_id}',
            data=json.dumps(update_data),
            content_type='application/json'
        )
        self.assertEqual(update_response.status_code, 200)
        self.assertTrue(json.loads(update_response.data)['data']['completed'])
        
        # Delete
        delete_response = self.client.delete(f'/api/todos/{todo_id}')
        self.assertEqual(delete_response.status_code, 200)
        
        # Verify deletion
        verify_response = self.client.get(f'/api/todos/{todo_id}')
        self.assertEqual(verify_response.status_code, 404)
    
    def test_multiple_todos_ordering(self):
        """Test that multiple todos are returned in correct order."""
        # Create todos with slight delays to ensure different timestamps
        import time
        
        id1 = self.create_sample_todo("First Todo")
        time.sleep(0.01)
        id2 = self.create_sample_todo("Second Todo")
        time.sleep(0.01)
        id3 = self.create_sample_todo("Third Todo")
        
        response = self.client.get('/api/todos')
        data = json.loads(response.data)
        
        # Should be ordered by created_at desc (newest first)
        self.assertEqual(data['data'][0]['title'], 'Third Todo')
        self.assertEqual(data['data'][1]['title'], 'Second Todo')
        self.assertEqual(data['data'][2]['title'], 'First Todo')
    
    # Model Tests
    def test_todo_repr(self):
        """Test Todo model __repr__ method."""
        with app.app_context():
            todo = Todo(title="Test Todo", description="Test Description")
            db.session.add(todo)
            db.session.commit()
            
            repr_string = repr(todo)
            self.assertIn('Todo', repr_string)
            self.assertIn(str(todo.id), repr_string)
            self.assertIn('Test Todo', repr_string)
    
    # Exception Handling Tests with Mocking
    def test_get_todos_exception_handling(self):
        """Test get_todos exception handling by mocking query failure."""
        from unittest.mock import patch
        
        with app.app_context():
            with patch('models.Todo.query') as mock_query:
                mock_query.order_by.return_value.all.side_effect = Exception("Database error")
                
                response = self.client.get('/api/todos')
                data = json.loads(response.data)
                
                self.assertEqual(response.status_code, 500)
                self.assertFalse(data['success'])
                self.assertEqual(data['error'], 'Failed to retrieve todos')
                self.assertIn('message', data)
    
    def test_create_todo_exception_handling(self):
        """Test create_todo exception handling by mocking commit failure."""
        from unittest.mock import patch
        
        with patch('app.db.session.commit') as mock_commit:
            mock_commit.side_effect = Exception("Database commit error")
            
            todo_data = {'title': 'Test Todo'}
            response = self.client.post(
                '/api/todos',
                data=json.dumps(todo_data),
                content_type='application/json'
            )
            data = json.loads(response.data)
            
            self.assertEqual(response.status_code, 500)
            self.assertFalse(data['success'])
            self.assertEqual(data['error'], 'Failed to create todo')
            self.assertIn('message', data)
    
    def test_update_todo_exception_handling(self):
        """Test update_todo exception handling by mocking commit failure."""
        from unittest.mock import patch
        
        todo_id = self.create_sample_todo()
        
        with patch('app.db.session.commit') as mock_commit:
            mock_commit.side_effect = Exception("Database commit error")
            
            update_data = {'title': 'Updated Title'}
            response = self.client.put(
                f'/api/todos/{todo_id}',
                data=json.dumps(update_data),
                content_type='application/json'
            )
            data = json.loads(response.data)
            
            self.assertEqual(response.status_code, 500)
            self.assertFalse(data['success'])
            self.assertEqual(data['error'], 'Failed to update todo')
            self.assertIn('message', data)
    
    def test_delete_todo_exception_handling(self):
        """Test delete_todo exception handling by mocking commit failure."""
        from unittest.mock import patch
        
        todo_id = self.create_sample_todo()
        
        with patch('app.db.session.commit') as mock_commit:
            mock_commit.side_effect = Exception("Database commit error")
            
            response = self.client.delete(f'/api/todos/{todo_id}')
            data = json.loads(response.data)
            
            self.assertEqual(response.status_code, 500)
            self.assertFalse(data['success'])
            self.assertEqual(data['error'], 'Failed to delete todo')
            self.assertIn('message', data)
    
    def test_500_error_handler(self):
        """Test 500 error handler is invoked."""
        from unittest.mock import patch
        
        # Trigger a 500 error by causing an exception in a route
        with app.app_context():
            with patch('models.Todo.query') as mock_query:
                mock_query.order_by.return_value.all.side_effect = Exception("Simulated error")
                
                response = self.client.get('/api/todos')
                data = json.loads(response.data)
                
                self.assertEqual(response.status_code, 500)
                self.assertFalse(data['success'])


if __name__ == '__main__':
    unittest.main()

# Made with Bob