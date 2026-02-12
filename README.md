# 🎯 AI Agent Task Manager

AI Agent 任务管理系统 - 帮助AI Agent管理复杂任务、跟踪进度、协调多任务

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Version](https://img.shields.io/badge/version-1.0.0-green.svg)

## ✨ 特性

### 📋 核心功能
- **任务CRUD**: 创建、读取、更新、删除任务
- **状态管理**: 待办、进行中、阻塞、完成
- **优先级系统**: 低/中/高/紧急四级优先级
- **依赖管理**: 任务依赖关系，避免循环依赖
- **标签系统**: 自定义标签，灵活分类
- **截止日期**: 设置和追踪任务截止时间

### 📊 可视化看板
- **拖拽操作**: 直观的任务状态切换
- **列视图**: 按状态分组的任务看板
- **实时统计**: 任务数量、完成率、逾期统计
- **进度追踪**: 检查清单和进度条
- **搜索过滤**: 按标题、标签、负责人筛选
- **排序功能**: 按优先级、日期、标题排序

### 🤖 AI Agent 特性
- **自动调度**: 智能任务分配算法
- **拓扑排序**: 自动生成执行计划
- **进度预测**: 预测项目完成时间
- **事件通知**: 任务状态变更通知
- **语音播报**: 甘雨语音播报任务状态（可选）

### 💾 数据管理
- **自动保存**: 每30秒自动保存
- **本地存储**: 浏览器localStorage持久化
- **导入导出**: JSON格式数据导出导入
- **多Agent支持**: 团队协作任务管理

## 🚀 快速开始

### 方法一：直接打开HTML
```bash
# 直接用浏览器打开
open index.html
# 或
python3 -m http.server 8080
# 然后访问 http://localhost:8080
```

### 方法二：使用Node.js服务器
```bash
npx serve .
# 然后访问 http://localhost:3000
```

## 📖 使用指南

### 快捷键
| 快捷键 | 功能 |
|--------|------|
| `Ctrl + N` | 新建任务 |
| `Esc` | 关闭弹窗 |

### 任务操作
1. **创建任务**: 点击"➕ 新建任务"按钮
2. **查看详情**: 点击任务卡片
3. **开始任务**: 点击"▶️ 开始"按钮
4. **完成任务**: 点击"✅ 完成"按钮
5. **删除任务**: 在详情页点击"🗑️ 删除"

### 拖拽操作
- 将任务拖到"🔥 进行中"列开始任务
- 将任务拖到"✅ 完成"列完成任务
- 将任务拖到"🚫 阻塞"列标记阻塞

## 🏗️ 项目结构

```
ai-task-manager/
├── index.html          # 主页面
├── src/
│   ├── TaskManager.js  # 核心任务管理逻辑
│   └── TaskBoard.js    # 可视化看板组件
├── README.md           # 本文档
└── LICENSE             # MIT许可证
```

## 💻 API 参考

### TaskManager

```javascript
const manager = TaskManager.getInstance();

// 创建任务
const task = manager.createTask({
    title: '任务标题',
    description: '任务描述',
    priority: Priority.HIGH,
    tags: ['重要', '开发'],
    dependencies: ['task_xxx'], // 依赖的任务ID
    dueDate: Date.now() + 86400000 // 截止日期
});

// 开始任务
manager.startTask(taskId);

// 完成任务
manager.completeTask(taskId);

// 添加依赖
manager.addDependency(taskId, dependencyId);

// 查询任务
const tasks = manager.getReadyTasks(); // 可开始的任务
const blocked = manager.getBlockedTasks(); // 阻塞的任务
const overdue = manager.getOverdueTasks(); // 逾期的任务

// 获取统计
const stats = manager.getStats();
// { total: 10, pending: 3, inProgress: 2, completed: 5, blocked: 0, overdue: 1 }

// 导出数据
const json = manager.exportJSON();
```

### TaskScheduler

```javascript
const scheduler = new TaskScheduler(manager);

// 获取下一个应该执行的任务
const nextTask = scheduler.getNextTask();

// 自动分配任务
scheduler.autoAssign(agentId);

// 生成执行计划
const plan = scheduler.generatePlan();

// 预测完成时间
const prediction = scheduler.predictCompletion();
```

### TaskAnnouncer (语音播报)

```javascript
const announcer = new TaskAnnouncer(manager);
announcer.enabled = true; // 启用语音播报
```

## 🎨 界面预览

```
┌─────────────────────────────────────────────────────────────┐
│ 🎯 AI Agent 任务看板                    共 6 个任务         │
│ 🟡 2  🔥 2  🚫 0  ✅ 2                               [➕新建] │
├─────────────────────────────────────────────────────────────┤
│ 🔍 搜索...                      优先级 ▽ 标签 ▽ 排序 ▽      │
├──────────┬──────────┬──────────┬──────────┬─────────────────┤
│ 📋 待办   │ ▶️就绪   │ 🔥进行中 │ 🚫阻塞   │ ✅ 完成         │
│ │        │ │        │ │        │ │        │ │              │
│ │        │ │        │ │        │ │        │ │              │
│ │ 2个    │ │ 1个    │ │ 2个    │ │ 0个    │ │ 3个          │
└──────────┴──────────┴──────────┴──────────┴─────────────────┘
```

## 🔧 扩展开发

### 自定义列配置

```javascript
const taskBoard = new TaskBoard('board', manager);

// 修改列配置
taskBoard.columns = [
    { id: 'todo', title: '📋 待办', status: 'pending' },
    { id: 'doing', title: '🔥 进行中', status: 'in_progress' },
    { id: 'done', title: '✅ 完成', status: 'completed' }
];
taskBoard.render();
```

### 自定义任务颜色

```javascript
const task = manager.createTask({
    title: '重要任务',
    color: '#ef4444' // 自定义颜色
});
```

### 监听任务事件

```javascript
manager.addListener((event, data) => {
    console.log(`任务事件: ${event}`, data);
    
    switch(event) {
        case 'taskCreated':
            // 新任务创建
            break;
        case 'taskStarted':
            // 任务开始
            break;
        case 'taskCompleted':
            // 任务完成
            break;
    }
});
```

## 📦 集成到现有项目

### 作为npm包使用

```javascript
// 打包后使用
import { TaskManager, TaskScheduler } from './dist/ai-task-manager.js';

const manager = new TaskManager();
// ...
```

### 与React/Vue集成

```javascript
// React 示例
function useTaskManager() {
    const [tasks, setTasks] = useState([]);
    
    useEffect(() => {
        const manager = TaskManager.getInstance();
        manager.load();
        
        const unsubscribe = manager.addListener((event, data) => {
            setTasks(Array.from(manager.tasks.values()));
        });
        
        return unsubscribe;
    }, []);
    
    return { tasks, manager };
}
```

## 🤝 贡献

欢迎贡献代码！请提交 Pull Request 或 Issue。

## 📄 许可证

MIT License - 详见 LICENSE 文件

## 👨‍💻 作者

**AI Agent Explorer**
- GitHub: [@perlinson](https://github.com/perlinson)
- 项目: [AI Game Engine](https://github.com/perlinson/ai-game-engine)

---

**🎯 让AI Agent的任务管理更简单！**
