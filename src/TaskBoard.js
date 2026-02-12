/**
 * AI Agent Task Board - 可视化任务看板
 */

class TaskBoard {
    constructor(containerId, taskManager) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            console.error(`Container ${containerId} not found`);
            return;
        }
        
        this.taskManager = taskManager;
        this.columns = [
            { id: 'backlog', title: '📋 待办', status: 'pending' },
            { id: 'ready', title: '▶️ 准备就绪', status: 'ready' },
            { id: 'inprogress', title: '🔥 进行中', status: 'in_progress' },
            { id: 'blocked', title: '🚫 阻塞', status: 'blocked' },
            { id: 'completed', title: '✅ 完成', status: 'completed' }
        ];
        
        this.filters = {
            search: '',
            priority: null,
            assignee: null,
            tag: null
        };
        
        this.sortBy = 'priority';
        this.ascending = false;
        
        this.init();
    }
    
    init() {
        this.render();
        this.setupEventListeners();
        
        // 监听任务变化
        this.taskManager.addListener((event, data) => {
            this.render();
        });
    }
    
    render() {
        this.container.innerHTML = `
            <div class="task-board">
                ${this.renderHeader()}
                ${this.renderFilters()}
                ${this.renderColumns()}
            </div>
        `;
        
        this.attachEventHandlers();
    }
    
    renderHeader() {
        const stats = this.taskManager.getStats();
        return `
            <div class="board-header">
                <div class="board-title">
                    <h2>🎯 AI Agent 任务看板</h2>
                    <span class="task-count">共 ${stats.total} 个任务</span>
                </div>
                <div class="board-stats">
                    <span class="stat pending">🟡 ${stats.pending}</span>
                    <span class="stat progress">🔥 ${stats.inProgress}</span>
                    <span class="stat blocked">🚫 ${stats.blocked}</span>
                    <span class="stat completed">✅ ${stats.completed}</span>
                    ${stats.overdue > 0 ? `<span class="stat overdue">⚠️ ${stats.overdue} 逾期</span>` : ''}
                </div>
                <div class="board-actions">
                    <button class="btn btn-primary" onclick="taskBoard.showCreateModal()">
                        ➕ 新建任务
                    </button>
                    <button class="btn btn-secondary" onclick="taskBoard.exportBoard()">
                        💾 导出
                    </button>
                    <button class="btn btn-secondary" onclick="taskBoard.clearBoard()">
                        🗑️ 清空
                    </button>
                </div>
            </div>
        `;
    }
    
    renderFilters() {
        const agents = Array.from(this.taskManager.agents.values());
        const allTags = this.getAllTags();
        
        return `
            <div class="board-filters">
                <div class="search-box">
                    <input type="text" 
                           placeholder="🔍 搜索任务..." 
                           value="${this.filters.search}"
                           oninput="taskBoard.setSearch(this.value)">
                </div>
                <div class="filter-group">
                    <select onchange="taskBoard.setPriority(this.value)">
                        <option value="">所有优先级</option>
                        <option value="4">🔴 紧急</option>
                        <option value="3">🟠 高</option>
                        <option value="2">🟡 中</option>
                        <option value="1">🟢 低</option>
                    </select>
                    <select onchange="taskBoard.setAssignee(this.value)">
                        <option value="">所有Agent</option>
                        ${agents.map(a => `<option value="${a.id}">${a.name}</option>`).join('')}
                    </select>
                    <select onchange="taskBoard.setTag(this.value)">
                        <option value="">所有标签</option>
                        ${allTags.map(t => `<option value="${t}">🏷️ ${t}</option>`).join('')}
                    </select>
                    <select onchange="taskBoard.setSort(this.value)">
                        <option value="priority">按优先级</option>
                        <option value="title">按标题</option>
                        <option value="createdAt">按创建时间</option>
                        <option value="dueDate">按截止日期</option>
                    </select>
                </div>
            </div>
        `;
    }
    
    renderColumns() {
        return `
            <div class="board-columns">
                ${this.columns.map(col => this.renderColumn(col)).join('')}
            </div>
        `;
    }
    
    renderColumn(column) {
        let tasks = this.getFilteredTasks();
        
        // 根据列类型过滤
        if (column.status === 'ready') {
            tasks = tasks.filter(t => t.canStart() && t.status === 'pending');
        } else if (column.status !== 'all') {
            tasks = tasks.filter(t => t.status === column.status);
        }
        
        // 排序
        tasks = this.taskManager.sort(tasks, this.sortBy, this.ascending);
        
        return `
            <div class="board-column" data-status="${column.id}">
                <div class="column-header">
                    <h3>${column.title}</h3>
                    <span class="column-count">${tasks.length}</span>
                </div>
                <div class="column-content" 
                     ondragover="taskBoard.handleDragOver(event)"
                     ondrop="taskBoard.handleDrop(event, '${column.status}')">
                    ${tasks.map(t => this.renderTaskCard(t)).join('')}
                    ${tasks.length === 0 ? '<div class="empty-column">暂无任务</div>' : ''}
                </div>
            </div>
        `;
    }
    
    renderTaskCard(task) {
        const priorityLabel = Priority.getLabel(task.priority);
        const dueDateStr = task.dueDate ? this.formatDate(task.dueDate) : '';
        const isOverdue = task.dueDate && task.dueDate < Date.now() && task.status !== 'completed';
        
        return `
            <div class="task-card" 
                 draggable="true" 
                 ondragstart="taskBoard.handleDragStart(event, '${task.id}')"
                 onclick="taskBoard.showTaskDetail('${task.id}')"
                 style="border-left-color: ${task.color}">
                <div class="task-header">
                    <span class="task-priority">${priorityLabel}</span>
                    ${task.attachments.length > 0 ? '<span class="task-attachment">📎</span>' : ''}
                </div>
                <h4 class="task-title">${this.escapeHtml(task.title)}</h4>
                ${task.description ? `<p class="task-desc">${this.escapeHtml(task.description.substring(0, 60))}${task.description.length > 60 ? '...' : ''}</p>` : ''}
                
                ${task.tags.length > 0 ? `
                    <div class="task-tags">
                        ${task.tags.slice(0, 3).map(t => `<span class="tag">${t}</span>`).join('')}
                    </div>
                ` : ''}
                
                ${task.checklists.length > 0 ? `
                    <div class="task-checklist">
                        <div class="checklist-progress">
                            <div class="progress-bar">
                                <div class="progress-fill" style="width: ${task.progress}%"></div>
                            </div>
                            <span>${task.checklists.filter(c => c.completed).length}/${task.checklists.length}</span>
                        </div>
                    </div>
                ` : ''}
                
                <div class="task-footer">
                    ${dueDateStr ? `<span class="task-due ${isOverdue ? 'overdue' : ''}">📅 ${dueDateStr}</span>` : ''}
                    ${task.assignee ? `<span class="task-assignee">👤 ${this.getAgentName(task.assignee)}</span>` : ''}
                    ${task.dependencies.length > 0 ? `<span class="task-deps">🔗 ${task.dependencies.length}</span>` : ''}
                    ${task.comments.length > 0 ? `<span class="task-comments">💬 ${task.comments.length}</span>` : ''}
                </div>
            </div>
        `;
    }
    
    getFilteredTasks() {
        let tasks = Array.from(this.taskManager.tasks.values());
        
        // 搜索过滤
        if (this.filters.search) {
            const q = this.filters.search.toLowerCase();
            tasks = tasks.filter(t => 
                t.title.toLowerCase().includes(q) ||
                t.description.toLowerCase().includes(q)
            );
        }
        
        // 优先级过滤
        if (this.filters.priority) {
            tasks = tasks.filter(t => t.priority === parseInt(this.filters.priority));
        }
        
        // Assignee过滤
        if (this.filters.assignee) {
            tasks = tasks.filter(t => t.assignee === this.filters.assignee);
        }
        
        // Tag过滤
        if (this.filters.tag) {
            tasks = tasks.filter(t => t.tags.includes(this.filters.tag));
        }
        
        return tasks;
    }
    
    getAllTags() {
        const tags = new Set();
        this.taskManager.tasks.forEach(t => t.tags.forEach(tag => tags.add(tag)));
        return Array.from(tags);
    }
    
    getAgentName(agentId) {
        const agent = this.taskManager.getAgent(agentId);
        return agent ? agent.name : '未知';
    }
    
    formatDate(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = date - now;
        
        if (diff < 0) return '已过期';
        if (diff < 24 * 60 * 60 * 1000) return '今天';
        if (diff < 48 * 60 * 60 * 1000) return '明天';
        
        return `${date.getMonth() + 1}/${date.getDate()}`;
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    // 事件处理
    setupEventListeners() {
        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.hideModals();
            }
            if (e.key === 'n' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                this.showCreateModal();
            }
        });
    }
    
    attachEventHandlers() {
        // Drag & Drop
        this.draggedTaskId = null;
    }
    
    handleDragStart(event, taskId) {
        this.draggedTaskId = taskId;
        event.dataTransfer.effectAllowed = 'move';
        event.target.style.opacity = '0.5';
    }
    
    handleDragOver(event) {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
    }
    
    handleDrop(event, status) {
        event.preventDefault();
        
        if (this.draggedTaskId) {
            const task = this.taskManager.getTask(this.draggedTaskId);
            if (task) {
                const statusMap = {
                    'backlog': 'pending',
                    'ready': 'pending',
                    'inprogress': 'in_progress',
                    'blocked': 'blocked',
                    'completed': 'completed'
                };
                
                const newStatus = statusMap[status] || status;
                
                if (newStatus === 'in_progress') {
                    this.taskManager.startTask(task.id);
                } else if (newStatus === 'completed') {
                    this.taskManager.completeTask(task.id);
                } else {
                    this.taskManager.updateTask(task.id, { status: newStatus });
                }
            }
            
            // 重置样式
            const card = document.querySelector('.task-card[style*="opacity: 0.5"]');
            if (card) card.style.opacity = '1';
        }
        
        this.draggedTaskId = null;
    }
    
    // 过滤器方法
    setSearch(query) {
        this.filters.search = query;
        this.render();
    }
    
    setPriority(priority) {
        this.filters.priority = priority;
        this.render();
    }
    
    setAssignee(assignee) {
        this.filters.assignee = assignee;
        this.render();
    }
    
    setTag(tag) {
        this.filters.tag = tag;
        this.render();
    }
    
    setSort(sortBy) {
        this.sortBy = sortBy;
        this.ascending = !this.ascending;
        this.render();
    }
    
    // 模态框
    showCreateModal() {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal">
                <div class="modal-header">
                    <h3>创建新任务</h3>
                    <button class="close-btn" onclick="taskBoard.hideModals()">✕</button>
                </div>
                <form onsubmit="taskBoard.createTask(event)">
                    <div class="form-group">
                        <label>任务标题 *</label>
                        <input type="text" name="title" required placeholder="输入任务标题">
                    </div>
                    <div class="form-group">
                        <label>描述</label>
                        <textarea name="description" rows="3" placeholder="任务详细描述..."></textarea>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label>优先级</label>
                            <select name="priority">
                                <option value="1">🟢 低</option>
                                <option value="2" selected>🟡 中</option>
                                <option value="3">🟠 高</option>
                                <option value="4">🔴 紧急</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>截止日期</label>
                            <input type="date" name="dueDate">
                        </div>
                    </div>
                    <div class="form-group">
                        <label>标签（逗号分隔）</label>
                        <input type="text" name="tags" placeholder="bug, feature, urgent">
                    </div>
                    <div class="form-group">
                        <label>依赖任务ID（可选）</label>
                        <input type="text" name="dependencies" placeholder="task_xxx, task_yyy">
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" onclick="taskBoard.hideModals()">取消</button>
                        <button type="submit" class="btn btn-primary">创建任务</button>
                    </div>
                </form>
            </div>
        `;
        document.body.appendChild(modal);
        
        setTimeout(() => {
            modal.classList.add('active');
        }, 10);
    }
    
    createTask(event) {
        event.preventDefault();
        const form = event.target;
        
        const task = this.taskManager.createTask({
            title: form.title.value,
            description: form.description.value,
            priority: parseInt(form.priority.value),
            dueDate: form.dueDate.value ? new Date(form.dueDate.value).getTime() : null,
            tags: form.tags.value ? form.tags.value.split(',').map(t => t.trim()) : [],
            dependencies: form.dependencies.value 
                ? form.dependencies.value.split(',').map(d => d.trim())
                : []
        });
        
        this.hideModals();
        this.render();
    }
    
    showTaskDetail(taskId) {
        const task = this.taskManager.getTask(taskId);
        if (!task) return;
        
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        
        const deps = task.dependencies.map(id => {
            const dep = this.taskManager.getTask(id);
            return dep ? `<span class="dep-task">${dep.title} (${dep.status})</span>` : id;
        }).join(', ');
        
        modal.innerHTML = `
            <div class="modal modal-large">
                <div class="modal-header">
                    <h3>${task.title}</h3>
                    <button class="close-btn" onclick="taskBoard.hideModals()">✕</button>
                </div>
                <div class="task-detail">
                    <div class="detail-section">
                        <span class="priority-badge ${Priority.getLabel(task.priority).includes('低') ? 'low' : Priority.getLabel(task.priority).includes('高') ? 'high' : 'medium'}">
                            ${Priority.getLabel(task.priority)}
                        </span>
                        <span class="status-badge ${task.status}">${task.status}</span>
                    </div>
                    
                    <p class="detail-description">${task.description || '暂无描述'}</p>
                    
                    ${task.checklists.length > 0 ? `
                        <div class="checklist">
                            <h4>📝 清单</h4>
                            ${task.checklists.map(item => `
                                <label class="checklist-item ${item.completed ? 'completed' : ''}">
                                    <input type="checkbox" 
                                           ${item.completed ? 'checked' : ''}
                                           onchange="taskBoard.toggleChecklist('${task.id}', '${item.id}')">
                                    ${item.text}
                                </label>
                            `).join('')}
                        </div>
                    ` : ''}
                    
                    ${deps ? `<div class="detail-deps"><h4>🔗 依赖</h4><p>${deps}</p></div>` : ''}
                    
                    ${task.tags.length > 0 ? `
                        <div class="detail-tags">
                            ${task.tags.map(t => `<span class="tag">${t}</span>`).join('')}
                        </div>
                    ` : ''}
                    
                    <div class="detail-meta">
                        <span>创建于: ${new Date(task.createdAt).toLocaleString()}</span>
                        ${task.dueDate ? `<span>截止: ${new Date(task.dueDate).toLocaleString()}</span>` : ''}
                    </div>
                </div>
                <div class="modal-actions">
                    ${task.status !== 'completed' ? `
                        <button class="btn btn-success" onclick="taskBoard.completeTask('${task.id}')">✅ 完成</button>
                    ` : ''}
                    ${task.status === 'pending' ? `
                        <button class="btn btn-warning" onclick="taskBoard.startTask('${task.id}')">▶️ 开始</button>
                    ` : ''}
                    <button class="btn btn-danger" onclick="taskBoard.deleteTask('${task.id}')">🗑️ 删除</button>
                    <button class="btn btn-secondary" onclick="taskBoard.hideModals()">关闭</button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        setTimeout(() => modal.classList.add('active'), 10);
    }
    
    toggleChecklist(taskId, itemId) {
        const task = this.taskManager.getTask(taskId);
        if (task) {
            task.toggleChecklistItem(itemId);
            this.render();
        }
    }
    
    completeTask(taskId) {
        this.taskManager.completeTask(taskId);
        this.hideModals();
        this.render();
    }
    
    startTask(taskId) {
        this.taskManager.startTask(taskId);
        this.hideModals();
        this.render();
    }
    
    deleteTask(taskId) {
        if (confirm('确定要删除这个任务吗？')) {
            this.taskManager.deleteTask(taskId);
            this.hideModals();
            this.render();
        }
    }
    
    hideModals() {
        const modals = document.querySelectorAll('.modal-overlay');
        modals.forEach(modal => {
            modal.classList.remove('active');
            setTimeout(() => modal.remove(), 300);
        });
    }
    
    // 导出
    exportBoard() {
        const json = this.taskManager.exportJSON();
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `task-board-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        
        URL.revokeObjectURL(url);
    }
    
    clearBoard() {
        if (confirm('确定要清空所有任务吗？此操作不可恢复！')) {
            this.taskManager.clear();
            this.render();
        }
    }
}

// 甘雨语音播报任务状态
class TaskAnnouncer {
    constructor(taskManager) {
        this.taskManager = taskManager;
        this.enabled = false;
        
        this.taskManager.addListener((event, data) => {
            if (this.enabled) {
                this.announce(event, data);
            }
        });
    }
    
    announce(event, data) {
        const messages = {
            'taskCreated': `新任务已创建：${data.title}`,
            'taskStarted': `开始执行任务：${data.title}`,
            'taskCompleted': `🎉 任务已完成：${data.title}`,
            'taskBlocked': `⚠️ 任务被阻塞：${data.title}`
        };
        
        const message = messages[event];
        if (message) {
            this.speak(message);
        }
    }
    
    speak(text) {
        // 使用语音合成
        if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = 'zh-CN';
            utterance.rate = 1;
            utterance.pitch = 1;
            speechSynthesis.speak(utterance);
        }
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { TaskBoard, TaskAnnouncer };
}
