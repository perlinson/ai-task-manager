/**
 * AI Agent Task Manager - 核心任务管理系统
 * 帮助AI Agent管理复杂任务、跟踪进度、协调多任务
 */

class TaskStatus {
    static PENDING = 'pending';
    static IN_PROGRESS = 'in_progress';
    static COMPLETED = 'completed';
    static BLOCKED = 'blocked';
    static CANCELLED = 'cancelled';
}

class Priority {
    static LOW = 1;
    static MEDIUM = 2;
    static HIGH = 3;
    static CRITICAL = 4;
    
    static getLabel(p) {
        const labels = {1: '🟢 低', 2: '🟡 中', 3: '🟠 高', 4: '🔴 紧急'};
        return labels[p] || '⚪ 未知';
    }
}

class Task {
    constructor(options = {}) {
        this.id = options.id || this.generateId();
        this.title = options.title || '未命名任务';
        this.description = options.description || '';
        this.status = options.status || TaskStatus.PENDING;
        this.priority = options.priority || Priority.MEDIUM;
        this.assignee = options.assignee || null; // Agent ID
        this.dependencies = options.dependencies || []; // 依赖的任务ID数组
        this.subtasks = options.subtasks || []; // 子任务数组
        this.tags = options.tags || [];
        this.createdAt = options.createdAt || Date.now();
        this.updatedAt = options.updatedAt || Date.now();
        this.dueDate = options.dueDate || null;
        this.completedAt = options.completedAt || null;
        this.metadata = options.metadata || {};
        this.progress = options.progress || 0; // 0-100
        this.estimatedHours = options.estimatedHours || null;
        this.actualHours = options.actualHours || 0;
        this.color = options.color || this.getRandomColor();
        this.checklists = options.checklists || [];
        this.comments = options.comments || [];
        this.attachments = options.attachments || [];
    }
    
    generateId() {
        return 'task_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
    }
    
    getRandomColor() {
        const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#06b6d4', '#3b82f6'];
        return colors[Math.floor(Math.random() * colors.length)];
    }
    
    isBlocked() {
        return this.dependencies.some(depId => {
            const task = TaskManager.getInstance().getTask(depId);
            return task && task.status !== TaskStatus.COMPLETED;
        });
    }
    
    canStart() {
        return this.status === TaskStatus.PENDING && !this.isBlocked();
    }
    
    addComment(agentId, text) {
        this.comments.push({
            id: 'comment_' + Date.now(),
            agentId,
            text,
            createdAt: Date.now()
        });
        this.updatedAt = Date.now();
    }
    
    addChecklistItem(text) {
        this.checklists.push({
            id: 'check_' + Date.now(),
            text,
            completed: false,
            completedAt: null
        });
        this.updatedAt = Date.now();
    }
    
    toggleChecklistItem(itemId) {
        const item = this.checklists.find(c => c.id === itemId);
        if (item) {
            item.completed = !item.completed;
            item.completedAt = item.completed ? Date.now() : null;
            this.updateProgress();
            this.updatedAt = Date.now();
        }
    }
    
    updateProgress() {
        if (this.checklists.length === 0) return;
        const completed = this.checklists.filter(c => c.completed).length;
        this.progress = Math.round((completed / this.checklists.length) * 100);
        
        if (this.progress === 100 && this.status !== TaskStatus.COMPLETED) {
            this.status = TaskStatus.COMPLETED;
            this.completedAt = Date.now();
        }
    }
    
    addSubtask(options) {
        const subtask = new Task({...options, parentId: this.id});
        this.subtasks.push(subtask);
        this.updatedAt = Date.now();
        return subtask;
    }
    
    toJSON() {
        return {
            id: this.id,
            title: this.title,
            description: this.description,
            status: this.status,
            priority: this.priority,
            assignee: this.assignee,
            dependencies: this.dependencies,
            tags: this.tags,
            createdAt: this.createdAt,
            updatedAt: this.updatedAt,
            dueDate: this.dueDate,
            completedAt: this.completedAt,
            progress: this.progress,
            estimatedHours: this.estimatedHours,
            actualHours: this.actualHours,
            color: this.color,
            checklists: this.checklists,
            comments: this.comments.length,
            subtasks: this.subtasks.map(s => s.toJSON())
        };
    }
}

class TaskManager {
    constructor() {
        this.tasks = new Map();
        this.agents = new Map();
        this.listeners = new Set();
        this.autoSave = true;
        this.storageKey = 'ai_task_manager_data';
    }
    
    static getInstance() {
        if (!TaskManager._instance) {
            TaskManager._instance = new TaskManager();
        }
        return TaskManager._instance;
    }
    
    // 任务CRUD
    createTask(options = {}) {
        const task = new Task(options);
        this.tasks.set(task.id, task);
        this.notifyListeners('taskCreated', task);
        this.save();
        return task;
    }
    
    getTask(id) {
        return this.tasks.get(id);
    }
    
    updateTask(id, updates) {
        const task = this.tasks.get(id);
        if (!task) return null;
        
        Object.assign(task, updates, {updatedAt: Date.now()});
        
        if (updates.status === TaskStatus.COMPLETED) {
            task.completedAt = Date.now();
            task.progress = 100;
        }
        
        this.notifyListeners('taskUpdated', task);
        this.save();
        return task;
    }
    
    deleteTask(id) {
        const task = this.tasks.get(id);
        if (!task) return false;
        
        // 移除依赖关系
        this.tasks.forEach(t => {
            t.dependencies = t.dependencies.filter(d => d !== id);
        });
        
        this.tasks.delete(id);
        this.notifyListeners('taskDeleted', {id});
        this.save();
        return true;
    }
    
    // 状态管理
    startTask(id, agentId = null) {
        const task = this.tasks.get(id);
        if (!task || !task.canStart()) return false;
        
        task.status = TaskStatus.IN_PROGRESS;
        task.assignee = agentId;
        task.startedAt = Date.now();
        this.notifyListeners('taskStarted', task);
        this.save();
        return true;
    }
    
    completeTask(id) {
        return this.updateTask(id, {
            status: TaskStatus.COMPLETED,
            progress: 100
        });
    }
    
    blockTask(id) {
        return this.updateTask(id, {status: TaskStatus.BLOCKED});
    }
    
    // 依赖管理
    addDependency(taskId, dependencyId) {
        const task = this.tasks.get(taskId);
        const dep = this.tasks.get(dependencyId);
        if (!task || !dep) return false;
        
        if (!task.dependencies.includes(dependencyId)) {
            task.dependencies.push(dependencyId);
            this.notifyListeners('dependencyAdded', {taskId, dependencyId});
            this.save();
        }
        return true;
    }
    
    removeDependency(taskId, dependencyId) {
        const task = this.tasks.get(taskId);
        if (!task) return false;
        
        task.dependencies = task.dependencies.filter(d => d !== dependencyId);
        this.notifyListeners('dependencyRemoved', {taskId, dependencyId});
        this.save();
        return true;
    }
    
    // 视图查询
    getTasksByStatus(status) {
        return Array.from(this.tasks.values()).filter(t => t.status === status);
    }
    
    getTasksByAgent(agentId) {
        return Array.from(this.tasks.values()).filter(t => t.assignee === agentId);
    }
    
    getTasksByPriority(priority) {
        return Array.from(this.tasks.values()).filter(t => t.priority === priority);
    }
    
    getBlockedTasks() {
        return Array.from(this.tasks.values()).filter(t => t.isBlocked());
    }
    
    getReadyTasks() {
        return Array.from(this.tasks.values()).filter(t => t.canStart());
    }
    
    getOverdueTasks() {
        const now = Date.now();
        return Array.from(this.tasks.values()).filter(t => 
            t.dueDate && t.dueDate < now && t.status !== TaskStatus.COMPLETED
        );
    }
    
    getTasksByTag(tag) {
        return Array.from(this.tasks.values()).filter(t => t.tags.includes(tag));
    }
    
    // 统计
    getStats() {
        const tasks = Array.from(this.tasks.values());
        return {
            total: tasks.length,
            pending: tasks.filter(t => t.status === TaskStatus.PENDING).length,
            inProgress: tasks.filter(t => t.status === TaskStatus.IN_PROGRESS).length,
            completed: tasks.filter(t => t.status === TaskStatus.COMPLETED).length,
            blocked: tasks.filter(t => t.status === TaskStatus.BLOCKED).length,
            overdue: this.getOverdueTasks().length,
            avgProgress: tasks.length > 0 
                ? Math.round(tasks.reduce((sum, t) => sum + t.progress, 0) / tasks.length) 
                : 0,
            byPriority: {
                low: tasks.filter(t => t.priority === Priority.LOW).length,
                medium: tasks.filter(t => t.priority === Priority.MEDIUM).length,
                high: tasks.filter(t => t.priority === Priority.HIGH).length,
                critical: tasks.filter(t => t.priority === Priority.CRITICAL).length
            }
        };
    }
    
    // Agent管理
    registerAgent(agent) {
        this.agents.set(agent.id, agent);
        this.notifyListeners('agentRegistered', agent);
    }
    
    getAgent(id) {
        return this.agents.get(id);
    }
    
    // 事件监听
    addListener(callback) {
        this.listeners.add(callback);
        return () => this.listeners.delete(callback);
    }
    
    notifyListeners(event, data) {
        this.listeners.forEach(cb => cb(event, data));
    }
    
    // 持久化
    save() {
        if (!this.autoSave) return;
        
        const data = {
            tasks: Array.from(this.tasks.entries()),
            agents: Array.from(this.agents.entries()),
            timestamp: Date.now()
        };
        
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(data));
        } catch (e) {
            console.warn('Failed to save:', e);
        }
    }
    
    load() {
        try {
            const data = localStorage.getItem(this.storageKey);
            if (!data) return false;
            
            const parsed = JSON.parse(data);
            
            // 恢复任务
            if (parsed.tasks) {
                this.tasks = new Map(parsed.tasks.map(([id, t]) => {
                    const task = new Task(t);
                    return [id, task];
                }));
            }
            
            // 恢复Agent
            if (parsed.agents) {
                this.agents = new Map(parsed.agents);
            }
            
            return true;
        } catch (e) {
            console.error('Failed to load:', e);
            return false;
        }
    }
    
    clear() {
        this.tasks.clear();
        this.agents.clear();
        localStorage.removeItem(this.storageKey);
        this.notifyListeners('cleared', {});
    }
    
    // 导出导入
    exportJSON() {
        return JSON.stringify({
            tasks: Array.from(this.tasks.values()).map(t => t.toJSON()),
            agents: Array.from(this.agents.entries()),
            exportedAt: new Date().toISOString()
        }, null, 2);
    }
    
    importJSON(jsonString) {
        try {
            const data = JSON.parse(jsonString);
            
            if (data.tasks) {
                data.tasks.forEach(t => {
                    this.createTask(t);
                });
            }
            
            return true;
        } catch (e) {
            console.error('Import failed:', e);
            return false;
        }
    }
    
    // 搜索
    search(query) {
        const q = query.toLowerCase();
        return Array.from(this.tasks.values()).filter(t => 
            t.title.toLowerCase().includes(q) ||
            t.description.toLowerCase().includes(q) ||
            t.tags.some(tag => tag.toLowerCase().includes(q))
        );
    }
    
    // 排序
    sort(tasks, sortBy = 'priority', ascending = false) {
        const comparators = {
            title: (a, b) => a.title.localeCompare(b.title),
            priority: (a, b) => b.priority - a.priority, // 高优先级在前
            createdAt: (a, b) => a.createdAt - b.createdAt,
            dueDate: (a, b) => (a.dueDate || Infinity) - (b.dueDate || Infinity),
            progress: (a, b) => a.progress - b.progress
        };
        
        const comparator = comparators[sortBy] || comparators.priority;
        const sorted = [...tasks].sort(comparator);
        
        return ascending ? sorted.reverse() : sorted;
    }
}

// 调度器 - 自动任务分配和优先级排序
class TaskScheduler {
    constructor(taskManager) {
        this.taskManager = taskManager;
        this.maxConcurrentTasks = 3;
    }
    
    // 获取下一个应该执行的任务
    getNextTask(agentId = null) {
        const readyTasks = this.taskManager.getReadyTasks();
        
        if (readyTasks.length === 0) return null;
        
        // 按优先级和依赖数量排序
        return readyTasks.sort((a, b) => {
            // 优先级高的先
            if (b.priority !== a.priority) {
                return b.priority - a.priority;
            }
            // 依赖少的先
            if (a.dependencies.length !== b.dependencies.length) {
                return a.dependencies.length - b.dependencies.length;
            }
            // 创建时间早的先
            return a.createdAt - b.createdAt;
        })[0];
    }
    
    // 自动分配任务给Agent
    autoAssign(agentId) {
        const task = this.getNextTask(agentId);
        if (task) {
            return this.taskManager.startTask(task.id, agentId);
        }
        return null;
    }
    
    // 生成执行计划
    generatePlan() {
        const tasks = Array.from(this.taskManager.tasks.values());
        const plan = [];
        const completed = new Set();
        
        // 拓扑排序 + 优先级排序
        while (tasks.length > 0) {
            const available = tasks
                .filter(t => !completed.has(t.id))
                .filter(t => t.dependencies.every(d => completed.has(d)))
                .sort((a, b) => {
                    if (b.priority !== a.priority) return b.priority - a.priority;
                    return a.createdAt - b.createdAt;
                });
            
            if (available.length === 0) break; // 循环依赖
            
            const task = available[0];
            plan.push(task);
            completed.add(task.id);
        }
        
        return plan;
    }
    
    // 预测完成时间
    predictCompletion() {
        const tasks = Array.from(this.taskManager.tasks.values());
        const pendingTasks = tasks.filter(t => t.status !== TaskStatus.COMPLETED);
        
        if (pendingTasks.length === 0) return null;
        
        const totalEstimated = pendingTasks.reduce((sum, t) => 
            sum + (t.estimatedHours || 1), 0);
        
        const avgHoursPerTask = totalEstimated / pendingTasks.length;
        const daysLeft = Math.ceil(pendingTasks.length * avgHoursPerTask / 8); // 假设每天8小时
        
        return {
            tasksRemaining: pendingTasks.length,
            estimatedDays: daysLeft,
            estimatedCompletionDate: new Date(Date.now() + daysLeft * 24 * 60 * 60 * 1000)
        };
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Task, TaskManager, TaskScheduler, TaskStatus, Priority };
}
