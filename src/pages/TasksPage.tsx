import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import {
  AlertTriangle,
  BellRing,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  Edit,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useSimulatedLoading } from "@/hooks/useSimulatedLoading";
import { Task } from "@/types/crm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { PriorityBadge } from "@/components/common/StatusBadge";
import { DataPagination } from "@/components/common/DataPagination";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { StatCardsSkeleton, TableSkeleton } from "@/components/common/Skeletons";
import { EmptyState } from "@/components/common/EmptyState";
import { TaskFormModal } from "@/components/tasks/TaskFormModal";
import { useToast } from "@/hooks/use-toast";

export default function TasksPage() {
  const {
    tasks,
    teamMembers,
    getLeadById,
    getMemberName,
    toggleTaskComplete,
    deleteTask,
  } = useCrm();
  const { toast } = useToast();
  const isLoading = useSimulatedLoading(320);

  const [tab, setTab] = useState<"all" | "upcoming" | "overdue" | "completed">("all");
  const [search, setSearch] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const nowMs = Date.now();

  const stats = useMemo(() => {
    const overdue = tasks.filter(
      (t) => !t.completed && new Date(t.dueDate).getTime() < nowMs,
    ).length;
    const upcoming = tasks.filter(
      (t) => !t.completed && new Date(t.dueDate).getTime() >= nowMs,
    ).length;
    const completed = tasks.filter((t) => t.completed).length;
    const reminders = tasks.filter((t) => !t.completed && t.reminderEnabled).length;
    return { overdue, upcoming, completed, reminders };
  }, [tasks, nowMs]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...tasks]
      .filter((task) => {
        const isOverdue = !task.completed && new Date(task.dueDate).getTime() < nowMs;
        if (tab === "upcoming" && (task.completed || isOverdue)) return false;
        if (tab === "overdue" && !isOverdue) return false;
        if (tab === "completed" && !task.completed) return false;

        if (assigneeFilter !== "all" && task.assignedToId !== assigneeFilter) return false;
        if (priorityFilter !== "all" && task.priority !== priorityFilter) return false;

        if (q) {
          const lead = getLeadById(task.leadId);
          const matchTitle = task.title.toLowerCase().includes(q);
          const matchLead = lead?.name.toLowerCase().includes(q);
          if (!matchTitle && !matchLead) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      });
  }, [tasks, tab, assigneeFilter, priorityFilter, search, nowMs, getLeadById]);

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedTasks = filteredTasks.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const simulateReminder = (task: Task) => {
    const lead = getLeadById(task.leadId);
    toast({
      title: `Reminder: ${task.title}`,
      description: `${task.type} follow-up${lead ? ` for ${lead.name}` : ""} due ${format(
        new Date(task.dueDate),
        "MMM d, h:mm a",
      )}.`,
    });
  };

  return (
    <div className="p-6 md:p-8 max-w-[1440px] mx-auto space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Follow-ups & Tasks</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Stay ahead of overdue callbacks, product demos, and scheduled prospect reminders.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingTask(null);
            setModalOpen(true);
          }}
          className="bg-primary text-primary-foreground shadow-lg shadow-primary/20"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Task
        </Button>
      </div>

      {isLoading ? (
        <StatCardsSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <Card className="glass-panel border-l-4 border-l-red-500">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Overdue</CardTitle>
              <AlertTriangle className="w-4 h-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-red-400">{stats.overdue}</div>
              <p className="text-xs text-muted-foreground mt-1">Require immediate follow-up</p>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-blue-500">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Upcoming</CardTitle>
              <CalendarClock className="w-4 h-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-foreground">{stats.upcoming}</div>
              <p className="text-xs text-muted-foreground mt-1">Scheduled in pipeline</p>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-emerald-500">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Completed</CardTitle>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-emerald-400">{stats.completed}</div>
              <p className="text-xs text-muted-foreground mt-1">Logged to lead timelines</p>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-amber-500">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Active Reminders</CardTitle>
              <BellRing className="w-4 h-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-foreground">{stats.reminders}</div>
              <p className="text-xs text-muted-foreground mt-1">UI reminder alerts armed</p>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="bg-card border border-border/60 rounded-xl shadow-xl overflow-hidden">
        <div className="p-4 border-b border-border/50 bg-muted/20 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <Tabs
            value={tab}
            onValueChange={(v) => {
              setTab(v as typeof tab);
              setPage(1);
            }}
          >
            <TabsList className="bg-background/60 border border-border/50">
              <TabsTrigger value="all">All ({tasks.length})</TabsTrigger>
              <TabsTrigger value="upcoming">Upcoming ({stats.upcoming})</TabsTrigger>
              <TabsTrigger value="overdue">Overdue ({stats.overdue})</TabsTrigger>
              <TabsTrigger value="completed">Completed ({stats.completed})</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-56">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Search tasks or leads..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-9 h-9 bg-background/60 border-border/60 text-xs"
              />
            </div>

            <Select
              value={assigneeFilter}
              onValueChange={(v) => {
                setAssigneeFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[155px] h-9 bg-background/60 border-border/60 text-xs">
                <SelectValue placeholder="All Assignees" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Assignees</SelectItem>
                {teamMembers.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={priorityFilter}
              onValueChange={(v) => {
                setPriorityFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-[130px] h-9 bg-background/60 border-border/60 text-xs">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priorities</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="overflow-x-auto">
          {isLoading ? (
            <TableSkeleton rows={6} />
          ) : paginatedTasks.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={CheckSquare}
                title="No tasks found"
                description="Create a new follow-up task or switch filter tabs."
              />
            </div>
          ) : (
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider text-[11px] font-semibold">
                <tr>
                  <th className="px-4 py-3.5 w-10">Done</th>
                  <th className="px-4 py-3.5 font-medium">Task</th>
                  <th className="px-4 py-3.5 font-medium">Lead</th>
                  <th className="px-4 py-3.5 font-medium">Type</th>
                  <th className="px-4 py-3.5 font-medium">Priority</th>
                  <th className="px-4 py-3.5 font-medium">Assignee</th>
                  <th className="px-4 py-3.5 font-medium">Due Date</th>
                  <th className="px-4 py-3.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {paginatedTasks.map((task) => {
                  const lead = getLeadById(task.leadId);
                  const isOverdue = !task.completed && new Date(task.dueDate).getTime() < nowMs;
                  return (
                    <tr key={task.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3.5">
                        <button
                          onClick={async () => {
                            try {
                              await toggleTaskComplete(task.id);
                              toast({
                                title: task.completed ? "Task reopened" : "Task completed",
                              });
                            } catch (error) {
                              toast({
                                title: "Task update failed",
                                description: error instanceof Error ? error.message : "Could not update task.",
                                variant: "destructive",
                              });
                            }
                          }}
                          className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                            task.completed
                              ? "bg-emerald-500 border-emerald-500 text-white"
                              : "border-border hover:border-primary"
                          }`}
                          aria-label="Toggle complete"
                        >
                          {task.completed && <CheckCircle2 className="w-3.5 h-3.5" />}
                        </button>
                      </td>
                      <td className="px-4 py-3.5 max-w-[300px]">
                        <p
                          className={`font-medium truncate ${
                            task.completed ? "line-through text-muted-foreground" : "text-foreground"
                          }`}
                        >
                          {task.title}
                        </p>
                        {task.description && (
                          <p className="text-xs text-muted-foreground truncate mt-0.5">
                            {task.description}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {lead ? (
                          <Link to={`/leads/${lead.id}`} className="text-xs text-primary hover:underline font-medium">
                            {lead.name}
                          </Link>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant="outline" className="bg-muted/40 border-border/60 text-xs">
                          {task.type}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <PriorityBadge priority={task.priority} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-muted-foreground">
                        {getMemberName(task.assignedToId)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs">
                        <span className={isOverdue ? "text-red-400 font-semibold" : "text-muted-foreground"}>
                          {format(new Date(task.dueDate), "MMM d, h:mm a")}
                          {isOverdue ? " (Overdue)" : ""}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          {task.reminderEnabled && !task.completed && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-amber-400 hover:text-amber-300"
                              onClick={() => simulateReminder(task)}
                              title="Simulate reminder alert"
                            >
                              <BellRing className="w-3.5 h-3.5" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            onClick={() => {
                              setEditingTask(task);
                              setModalOpen(true);
                            }}
                            title="Edit task"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-red-400"
                            onClick={() => setConfirmDeleteId(task.id)}
                            title="Delete task"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {!isLoading && filteredTasks.length > 0 && (
          <DataPagination
            currentPage={currentPage}
            totalItems={filteredTasks.length}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(s) => {
              setPageSize(s);
              setPage(1);
            }}
            itemLabel="tasks"
          />
        )}
      </div>

      <TaskFormModal
        open={modalOpen}
        onOpenChange={(val) => {
          setModalOpen(val);
          if (!val) setEditingTask(null);
        }}
        task={editingTask}
      />

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteId(null);
        }}
        title="Delete follow-up task?"
        description="This permanently removes this task from the database."
        confirmLabel="Delete Task"
        onConfirm={async () => {
          if (confirmDeleteId) {
            try {
              await deleteTask(confirmDeleteId);
              toast({ title: "Task deleted" });
            } catch (error) {
              toast({
                title: "Task deletion failed",
                description: error instanceof Error ? error.message : "Could not delete task.",
                variant: "destructive",
              });
            }
          }
          setConfirmDeleteId(null);
        }}
      />
    </div>
  );
}
