"use client";

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Spinner } from "@/components/ui/spinner"
import { CrmTaskType, apiCreateTask } from "@/lib/api/crm";
import { getApiErrorMessage } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { fromLocalInput, selectClass, useMembers } from "@/components/crm/common";

export function TaskFormDialog({
  open,
  onOpenChange,
  leadId,
  dealId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leadId?: string;
  dealId?: string;
}) {
  const qc = useQueryClient();
  const members = useMembers();
  const [title, setTitle] = useState("");
  const [type, setType] = useState<CrmTaskType>("call");
  const [due, setDue] = useState("");
  const [assignee, setAssignee] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (open) {
      setTitle("");
      setType("call");
      setDue("");
      setAssignee("");
      setDescription("");
    }
  }, [open]);

  const save = useMutation({
    mutationFn: () =>
      apiCreateTask({
        title: title.trim(),
        type,
        due_at: fromLocalInput(due),
        assignee_user_id: assignee || null,
        description: description.trim() || null,
        lead_id: leadId ?? null,
        deal_id: dealId ?? null,
      }),
    onSuccess: () => {
      toast.success("Task created");
      qc.invalidateQueries({ queryKey: ["crm"] });
      onOpenChange(false);
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not create task")),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New follow-up</DialogTitle>
          <DialogDescription>A call, message or to-do with an optional due time.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return toast.error("Title is required");
            save.mutate();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="task-title">Title</Label>
            <Input id="task-title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="task-type">Type</Label>
              <select id="task-type" className={selectClass} value={type} onChange={(e) => setType(e.target.value as CrmTaskType)}>
                <option value="call">Call</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="email">Email</option>
                <option value="todo">To-do</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="task-due">Due</Label>
              <Input id="task-due" type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="task-assignee">Assignee</Label>
            <select id="task-assignee" className={selectClass} value={assignee} onChange={(e) => setAssignee(e.target.value)}>
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.user_id} value={m.user_id}>{m.full_name}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="task-desc">Details</Label>
            <Input id="task-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={save.isPending}>
              {save.isPending && <Spinner className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              Create task
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
