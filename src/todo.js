const mongoose = require('mongoose');

const todoSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, 'Task title is required'],
            trim: true,
            maxlength: [200, 'Title cannot exceed 200 characters']
        },
        description: {
            type: String,
            trim: true,
            maxlength: [1000, 'Description cannot exceed 1000 characters'],
            default: ''
        },
        priority: {
            type: String,
            enum: ['low', 'medium', 'high'],
            default: 'medium'
        },
        completed: {
            type: Boolean,
            default: false
        }
    },
    {
        collection: 'todos',
        timestamps: true
    }
);

// Index for better performance
todoSchema.index({ completed: 1 });
todoSchema.index({ priority: 1 });
todoSchema.index({ createdAt: -1 });

const Todo = mongoose.model('Todo', todoSchema);

module.exports = {
    Todo
};