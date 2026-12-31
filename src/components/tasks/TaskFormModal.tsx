import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Task, TaskPriority, TaskType } from "@/types/crm";
import { useCrm } from "@/context/CrmContext";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { DatePicker } from "@/components/common/DatePickers";

const taskSchema = z.object({
  title: z.string().trim().min(3, "Task title must be at least 3 characters"),
  description: z.string().trim().optional(),
  leadId: z.string(),
  assignedToId: z.string().min(1, "Select an assignee"),
  type: z.enum([
    "Call",
    "WhatsApp",
    "Email",
    "Quote Follow-up",
    "Itinerary Review",
    "Payment Reminder",
    "Visa / Docs",
  ]),
  priority: z.enum(["high", "medium", "low"]),
  dueDatePart: z.string().min(1, "Select due date"),
  dueTimePart: z.string().min(1, "Select due time"),
  reminderEnabled: z.boolean(),
  reminderMinutesBefore: z.coerce.number().min(5).max(1440),
});

type TaskFormValues = z.infer<typeof taskSchema>;

interface TaskFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task?: Task | null;
}

export function TaskFormModal({ open, onOpenChange, task }: TaskFormModalProps) {
  const { leads, teamMembers, addTask, updateTask } = useCrm();
  const { toast } = useToast();
  const activeMembers = teamMembers.filter((m) => m.active);
  const isEditing = Boolean(task);

  const form = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: "",
      description: "",
      leadId: "none",
      assignedToId: activeMembers[0]?.id || "usr-1",
      type: "Call",
      priority: "medium",
      dueDatePart: new Date().toISOString().slice(0, 10),
      dueTimePart: "14:00",
      reminderEnabled: true,
      reminderMinutesBefore: 30,
    },
  });

  useEffect(() => {
    if (open) {
      if (task) {
        const d = new Date(task.dueDate);
        const dateStr = d.toISOString().slice(0, 10);
        const timeStr = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
        form.reset({
          title: task.title,
          description: task.description,
          leadId: task.leadId || "none",
          assignedToId: task.assignedToId,
          type: task.type,
          priority: task.priority,
          dueDatePart: dateStr,
          dueTimePart: timeStr,
          reminderEnabled: task.reminderEnabled,
          reminderMinutesBefore: task.reminderMinutesBefore,
        });
      } else {
        form.reset({
          title: "",
          description: "",
          leadId: leads[0]?.id || "none",
          assignedToId: activeMembers[0]?.id || "usr-1",
          type: "Call",
          priority: "medium",
          dueDatePart: new Date().toISOString().slice(0, 10),
          dueTimePart: "14:00",
          reminderEnabled: true,
          reminderMinutesBefore: 30,
        });
      }
    }
  }, [open, task]);

  const onSubmit = async (values: TaskFormValues) => {
    const dueDate = new Date(`${values.dueDatePart}T${values.dueTimePart}:00`).toISOString();
    const leadId = values.leadId === "none" ? null : values.leadId;

    try {
      if (task) {
        await updateTask(task.id, {
          title: values.title,
          description: values.description || "",
          leadId,
          assignedToId: values.assignedToId,
          type: values.type as TaskType,
          priority: values.priority as TaskPriority,
          dueDate,
          reminderEnabled: values.reminderEnabled,
          reminderMinutesBefore: values.reminderMinutesBefore,
        });
        toast({ title: "Task updated" });
      } else {
        await addTask({
          title: values.title,
          description: values.description || "",
          leadId,
          assignedToId: values.assignedToId,
          type: values.type as TaskType,
          priority: values.priority as TaskPriority,
          dueDate,
          reminderEnabled: values.reminderEnabled,
          reminderMinutesBefore: values.reminderMinutesBefore,
        });
        toast({ title: "Follow-up task created" });
      }

      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Task could not be saved",
        description: error instanceof Error ? error.message : "Failed to save task.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border/60 sm:max-w-[540px]">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Follow-up Task" : "Add Follow-up Task"}</DialogTitle>
          <DialogDescription>
            Schedule outreach with reminder preferences and lead attribution.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label htmlFor="task-title">Task Title *</Label>
            <Input
              id="task-title"
              placeholder="e.g., Discovery call with prospect"
              className="bg-background/60"
              {...form.register("title")}
            />
            {form.formState.errors.title && (
              <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Linked Lead</Label>
              <Select
                value={form.watch("leadId")}
                onValueChange={(v) => form.setValue("leadId", v)}
              >
                <SelectTrigger className="bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No linked lead</SelectItem>
                  {leads.slice(0, 30).map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.name} ({l.destination})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Assign To</Label>
              <Select
                value={form.watch("assignedToId")}
                onValueChange={(v) => form.setValue("assignedToId", v)}
              >
                <SelectTrigger className="bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {activeMembers.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Task Type</Label>
              <Select
                value={form.watch("type")}
                onValueChange={(v) => form.setValue("type", v as TaskType)}
              >
                <SelectTrigger className="bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(
                    [
                      "Call",
                      "WhatsApp",
                      "Email",
                      "Quote Follow-up",
                      "Itinerary Review",
                      "Payment Reminder",
                      "Visa / Docs",
                    ] as TaskType[]
                  ).map(
                    (t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select
                value={form.watch("priority")}
                onValueChange={(v) => form.setValue("priority", v as TaskPriority)}
              >
                <SelectTrigger className="bg-background/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="task-due-date">Due Date</Label>
              <DatePicker
                id="task-due-date"
                value={form.watch("dueDatePart")}
                onChange={(val) => form.setValue("dueDatePart", val, { shouldValidate: true })}
                placeholder="Select due date"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="task-due-time">Due Time</Label>
              <Input
                id="task-due-time"
                type="time"
                className="bg-background/60 font-mono cursor-pointer"
                {...form.register("dueTimePart")}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 p-3 rounded-lg bg-background/40 border border-border/50">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="task-reminder"
                checked={form.watch("reminderEnabled")}
                onCheckedChange={(v) => form.setValue("reminderEnabled", Boolean(v))}
              />
              <Label htmlFor="task-reminder" className="text-xs cursor-pointer">
                Enable simulated follow-up reminder
              </Label>
            </div>
            {form.watch("reminderEnabled") && (
              <Select
                value={String(form.watch("reminderMinutesBefore"))}
                onValueChange={(v) => form.setValue("reminderMinutesBefore", Number(v))}
              >
                <SelectTrigger className="w-[140px] h-8 bg-background/60 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="15">15 min before</SelectItem>
                  <SelectItem value="30">30 min before</SelectItem>
                  <SelectItem value="60">1 hour before</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-desc">Notes</Label>
            <Textarea
              id="task-desc"
              placeholder="Optional talking points or context..."
              className="bg-background/60 min-h-[70px] resize-none"
              {...form.register("description")}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">{isEditing ? "Save Task" : "Create Task"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
