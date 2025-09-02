const express = require('express');
const cors = require('cors');
const path = require('path');
const { connectDB } = require('./database');
const { Todo } = require('./todo');
const { User } = require('./user');

const app = express();

// Middleware
app.use(express.json());
app.use(cors());

// Serve static files from the current directory
app.use(express.static(__dirname));

// Initialize database connection
async function initializeDB() {
    try {
        await connectDB();
        console.log('🎯 Database initialized successfully');
    } catch (error) {
        console.error('❌ Database initialization failed:', error);
        process.exit(1);
    }
}

// Routes

// Serve the main HTML file
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// 1. GET all tasks
app.get('/api/todos', async (req, res) => {
    try {
        const todos = await Todo.find({}).sort({ createdAt: -1 });
        res.json({ 
            success: true, 
            data: todos,
            count: todos.length 
        });
    } catch (error) {
        console.error('Error fetching todos:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// 2. GET single task by ID
app.get('/api/todos/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        const todo = await Todo.findById(id);
        if (!todo) {
            return res.status(404).json({ 
                success: false, 
                error: 'Task not found' 
            });
        }
        
        res.json({ 
            success: true, 
            data: todo 
        });
    } catch (error) {
        console.error('Error fetching todo:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ 
                success: false, 
                error: 'Invalid task ID format' 
            });
        }
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// 3. CREATE new task
app.post('/api/todos', async (req, res) => {
    try {
        const { title, description, priority = 'medium' } = req.body;
        
        if (!title || title.trim() === '') {
            return res.status(400).json({ 
                success: false, 
                error: 'Task title is required' 
            });
        }

        const newTodo = new Todo({
            title: title.trim(),
            description: description ? description.trim() : '',
            priority,
            completed: false
        });

        const savedTodo = await newTodo.save();
        
        res.status(201).json({ 
            success: true, 
            message: 'Task created successfully',
            data: savedTodo 
        });
    } catch (error) {
        console.error('Error creating todo:', error);
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({ 
                success: false, 
                error: errors.join(', ') 
            });
        }
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// 4. UPDATE task
app.put('/api/todos/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, priority, completed } = req.body;

        const updateData = {};
        
        if (title !== undefined) updateData.title = title.trim();
        if (description !== undefined) updateData.description = description.trim();
        if (priority !== undefined) updateData.priority = priority;
        if (completed !== undefined) updateData.completed = completed;

        const updatedTodo = await Todo.findByIdAndUpdate(
            id,
            updateData,
            { 
                new: true, 
                runValidators: true 
            }
        );

        if (!updatedTodo) {
            return res.status(404).json({ 
                success: false, 
                error: 'Task not found' 
            });
        }

        res.json({ 
            success: true, 
            message: 'Task updated successfully',
            data: updatedTodo 
        });
    } catch (error) {
        console.error('Error updating todo:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ 
                success: false, 
                error: 'Invalid task ID format' 
            });
        }
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({ 
                success: false, 
                error: errors.join(', ') 
            });
        }
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// 5. DELETE single task
app.delete('/api/todos/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        const deletedTodo = await Todo.findByIdAndDelete(id);
        
        if (!deletedTodo) {
            return res.status(404).json({ 
                success: false, 
                error: 'Task not found' 
            });
        }

        res.json({ 
            success: true, 
            message: 'Task deleted successfully',
            data: deletedTodo 
        });
    } catch (error) {
        console.error('Error deleting todo:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ 
                success: false, 
                error: 'Invalid task ID format' 
            });
        }
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// 6. DELETE all tasks
app.delete('/api/todos', async (req, res) => {
    try {
        const result = await Todo.deleteMany({});
        res.json({ 
            success: true, 
            message: `${result.deletedCount} tasks deleted successfully`,
            deletedCount: result.deletedCount 
        });
    } catch (error) {
        console.error('Error deleting all todos:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// 7. Toggle task completion
app.patch('/api/todos/:id/toggle', async (req, res) => {
    try {
        const { id } = req.params;
        
        const todo = await Todo.findById(id);
        if (!todo) {
            return res.status(404).json({ 
                success: false, 
                error: 'Task not found' 
            });
        }

        todo.completed = !todo.completed;
        const updatedTodo = await todo.save();

        res.json({ 
            success: true, 
            message: 'Task status updated successfully',
            data: updatedTodo 
        });
    } catch (error) {
        console.error('Error toggling todo:', error);
        if (error.name === 'CastError') {
            return res.status(400).json({ 
                success: false, 
                error: 'Invalid task ID format' 
            });
        }
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// 8. GET tasks by status (completed/pending)
app.get('/api/todos/status/:status', async (req, res) => {
    try {
        const { status } = req.params;
        let filter = {};
        
        if (status === 'completed') {
            filter.completed = true;
        } else if (status === 'pending') {
            filter.completed = false;
        }

        const todos = await Todo.find(filter).sort({ createdAt: -1 });
        res.json({ 
            success: true, 
            data: todos,
            count: todos.length 
        });
    } catch (error) {
        console.error('Error fetching todos by status:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// 9. GET tasks by priority
app.get('/api/todos/priority/:priority', async (req, res) => {
    try {
        const { priority } = req.params;
        
        if (!['low', 'medium', 'high'].includes(priority)) {
            return res.status(400).json({ 
                success: false, 
                error: 'Invalid priority. Must be low, medium, or high' 
            });
        }

        const todos = await Todo.find({ priority }).sort({ createdAt: -1 });
        res.json({ 
            success: true, 
            data: todos,
            count: todos.length 
        });
    } catch (error) {
        console.error('Error fetching todos by priority:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// 10. GET task statistics
app.get('/api/todos/stats', async (req, res) => {
    try {
        const totalTasks = await Todo.countDocuments();
        const completedTasks = await Todo.countDocuments({ completed: true });
        const pendingTasks = await Todo.countDocuments({ completed: false });
        
        const priorityStats = await Todo.aggregate([
            {
                $group: {
                    _id: '$priority',
                    count: { $sum: 1 }
                }
            }
        ]);

        const stats = {
            total: totalTasks,
            completed: completedTasks,
            pending: pendingTasks,
            priority: {
                high: 0,
                medium: 0,
                low: 0
            }
        };

        priorityStats.forEach(stat => {
            stats.priority[stat._id] = stat.count;
        });

        res.json({ 
            success: true, 
            data: stats 
        });
    } catch (error) {
        console.error('Error fetching todo stats:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// User routes (bonus features)

// 11. CREATE user
app.post('/api/users', async (req, res) => {
    try {
        const { userName, email, password } = req.body;

        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ 
                success: false, 
                error: 'User with this email already exists' 
            });
        }

        const newUser = new User({
            userName,
            email,
            password
        });

        const savedUser = await newUser.save();
        
        // Don't send password in response
        const userResponse = {
            _id: savedUser._id,
            userName: savedUser.userName,
            email: savedUser.email,
            createdAt: savedUser.createdAt,
            updatedAt: savedUser.updatedAt
        };

        res.status(201).json({ 
            success: true, 
            message: 'User created successfully',
            data: userResponse 
        });
    } catch (error) {
        console.error('Error creating user:', error);
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({ 
                success: false, 
                error: errors.join(', ') 
            });
        }
        if (error.code === 11000) {
            return res.status(400).json({ 
                success: false, 
                error: 'Email already exists' 
            });
        }
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// 12. GET all users
app.get('/api/users', async (req, res) => {
    try {
        const users = await User.find({}).select('-password').sort({ createdAt: -1 });
        res.json({ 
            success: true, 
            data: users,
            count: users.length 
        });
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message 
        });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        success: true, 
        message: 'TODO API with Mongoose is running!',
        timestamp: new Date(),
        database: 'MongoDB with Mongoose',
        status: 'healthy'
    });
});

// API info endpoint
app.get('/api', (req, res) => {
    res.json({
        success: true,
        message: 'Professional Todo API with Mongoose',
        version: '2.0.0',
        database: 'MongoDB with Mongoose ODM',
        endpoints: {
            todos: {
                'GET /api/todos': 'Get all tasks',
                'GET /api/todos/:id': 'Get single task',
                'POST /api/todos': 'Create new task',
                'PUT /api/todos/:id': 'Update task',
                'DELETE /api/todos/:id': 'Delete task',
                'DELETE /api/todos': 'Delete all tasks',
                'PATCH /api/todos/:id/toggle': 'Toggle completion status',
                'GET /api/todos/status/:status': 'Get tasks by status (completed/pending)',
                'GET /api/todos/priority/:priority': 'Get tasks by priority (low/medium/high)',
                'GET /api/todos/stats': 'Get task statistics'
            },
            users: {
                'GET /api/users': 'Get all users',
                'POST /api/users': 'Create new user'
            },
            system: {
                'GET /api/health': 'Health check',
                'GET /api': 'API information'
            }
        }
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Unhandled Error:', err);
    res.status(500).json({ 
        success: false, 
        error: 'Internal server error' 
    });
});

// 404 handler for API routes
app.use('/api/*', (req, res) => {
    res.status(404).json({ 
        success: false, 
        error: 'API route not found' 
    });
});

// 404 handler for other routes
app.use('*', (req, res) => {
    res.status(404).sendFile(path.join(__dirname, 'index.html'));
});

// Start server
const PORT = process.env.PORT || 3000;

async function startServer() {
    try {
        await initializeDB();
        
        app.listen(PORT, () => {
            console.log(`🚀 Professional TODO Server with Mongoose running on port ${PORT}`);
            console.log(`📍 API Base URL: http://localhost:${PORT}/api`);
            console.log(`🌐 Web App: http://localhost:${PORT}`);
            console.log(`📊 Database: MongoDB with Mongoose ODM`);
            console.log(`📝 Collections: todos, students`);
            console.log(`⚡ Enhanced with validation and error handling`);
        });
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
}

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🔄 Shutting down gracefully...');
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('\n🔄 Shutting down gracefully...');
    process.exit(0);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    console.error('❌ Uncaught Exception:', error);
    process.exit(1);
});

process.on('unhandledRejection', (error) => {
    console.error('❌ Unhandled Rejection:', error);
    process.exit(1);
});

startServer().catch(console.error);