import { useState, useEffect } from "react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import "./App.css";

function App() {
  const [taskText, setTaskText] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [dueDate, setDueDate] = useState("");
  const [search, setSearch] = useState("");
  const [editTask, setEditTask] = useState(null);

  const [tasks, setTasks] = useState(() => {
    const saved = localStorage.getItem("kanbanTasks");
    return saved
      ? JSON.parse(saved)
      : { todo: [], inprogress: [], done: [] };
  });

  useEffect(() => {
    localStorage.setItem("kanbanTasks", JSON.stringify(tasks));
  }, [tasks]);

  const isOverdue = (date, column) => {
    if (!date || column === "done") return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(date);
    due.setHours(0, 0, 0, 0);
    return due < today;
  };

  const sortTasks = (list, column) => {
    return [...list].sort((a, b) => {
      const ao = isOverdue(a.dueDate, column);
      const bo = isOverdue(b.dueDate, column);
      if (ao && !bo) return -1;
      if (!ao && bo) return 1;
      return 0;
    });
  };

  const addOrUpdateTask = () => {
    if (!taskText.trim()) return;

    if (editTask) {
      const updated = tasks[editTask.column].map((t) =>
        t.id === editTask.id
          ? { ...t, text: taskText, priority, dueDate }
          : t
      );
      setTasks({ ...tasks, [editTask.column]: updated });
      setEditTask(null);
    } else {
      const newTask = {
        id: Date.now().toString(),
        text: taskText,
        priority,
        dueDate
      };
      setTasks({ ...tasks, todo: [...tasks.todo, newTask] });
    }

    setTaskText("");
    setDueDate("");
  };

  const deleteTask = (column, index) => {
    const list = [...tasks[column]];
    list.splice(index, 1);
    setTasks({ ...tasks, [column]: list });
  };

  const handleDragEnd = (result) => {
    if (!result.destination) return;

    const sourceCol = result.source.droppableId;
    const destCol = result.destination.droppableId;

    const sourceList = [...tasks[sourceCol]];
    const [moved] = sourceList.splice(result.source.index, 1);

    const destList = [...tasks[destCol]];
    destList.splice(result.destination.index, 0, moved);

    setTasks({
      ...tasks,
      [sourceCol]: sourceList,
      [destCol]: destList
    });
  };

  const totalTasks =
    tasks.todo.length +
    tasks.inprogress.length +
    tasks.done.length;

  const completedTasks = tasks.done.length;
  const inProgressTasks = tasks.inprogress.length;
  const waitingTasks = tasks.todo.length;

  const progressPercent =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  return (
    <div className="app">
      <h1>Kanban Board</h1>

      <div className="add-task">
        <input
          type="text"
          placeholder="Enter task"
          value={taskText}
          onChange={(e) => setTaskText(e.target.value)}
        />

        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />

        <select value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option>High</option>
          <option>Medium</option>
          <option>Low</option>
        </select>

        <button onClick={addOrUpdateTask}>
          {editTask ? "Update" : "Add Task"}
        </button>
      </div>

      <input
        className="search"
        type="text"
        placeholder="Search task..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="layout">
        <DragDropContext onDragEnd={handleDragEnd}>
          <div className="board">
            {Object.keys(tasks).map((column) => (
              <Droppable droppableId={column} key={column}>
                {(provided) => (
                  <div
                    className="column"
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                  >
                    <h2>{column.toUpperCase()}</h2>

                    {sortTasks(
                      tasks[column].filter((t) =>
                        t.text.toLowerCase().includes(search.toLowerCase())
                      ),
                      column
                    ).map((task, index) => (
                      <Draggable
                        key={task.id}
                        draggableId={task.id}
                        index={index}
                      >
                        {(provided) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className={`task ${task.priority.toLowerCase()} ${
                              isOverdue(task.dueDate, column) ? "overdue" : ""
                            }`}
                          >
                            <p>{task.text}</p>

                            <small>Priority: {task.priority}</small>
                            <br />

                            {task.dueDate && (
                              <small>
                                Due: {task.dueDate}{" "}
                                {isOverdue(task.dueDate, column) && (
                                  <span className="badge">OVERDUE</span>
                                )}
                              </small>
                            )}

                            <div className="task-actions">
                              <button
                                onClick={() => {
                                  setEditTask({ ...task, column });
                                  setTaskText(task.text);
                                  setPriority(task.priority);
                                  setDueDate(task.dueDate || "");
                                }}
                              >
                                ✏️
                              </button>

                              <button
                                onClick={() => deleteTask(column, index)}
                              >
                                ❌
                              </button>
                            </div>
                          </div>
                        )}
                      </Draggable>
                    ))}

                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            ))}
          </div>
        </DragDropContext>

        <div className="dashboard">
          <h4>PROJECT</h4>
          <h3>Kanban Board</h3>

          <div
            className="progress-circle"
            style={{
              background: `conic-gradient(
                #1abc9c ${progressPercent * 3.6}deg,
                #e6e6e6 0deg
              )`
            }}
          >
            <div className="progress-inner">
              <span>{progressPercent}%</span>
            </div>
          </div>

          <h4>Tasks</h4>

          <div className="stats">
            <div className="stat-box">
              <span>Total</span>
              <strong>{totalTasks}</strong>
            </div>

            <div className="stat-box">
              <span>In Progress</span>
              <strong>{inProgressTasks}</strong>
            </div>

            <div className="stat-box">
              <span>Waiting</span>
              <strong>{waitingTasks}</strong>
            </div>

            <div className="stat-box">
              <span>Completed</span>
              <strong>{completedTasks}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
