import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Edit,
  Plus,
  Search,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { useAuth } from "@/context/AuthContext";
import { useSimulatedLoading } from "@/hooks/useSimulatedLoading";
import { User, UserRole } from "@/types/crm";
import { formatCurrency, getInitials } from "@/utils/crmHelpers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RoleBadge } from "@/components/common/StatusBadge";
import { StatCardsSkeleton, TableSkeleton } from "@/components/common/Skeletons";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useToast } from "@/hooks/use-toast";

export default function TeamPage() {
  const {
    teamMembers,
    leads,
    settings,
    addTeamMember,
    updateTeamMember,
    bulkAssignLeads,
  } = useCrm();
  const { hasPermission } = useAuth();
  const { toast } = useToast();
  const isLoading = useSimulatedLoading(320);

  const canManageTeam = hasPermission("manage_team");
  const canAssignLeads = hasPermission("assign_leads");

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<User | null>(null);
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPassword, setFormPassword] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formDept, setFormDept] = useState("Inside Sales");
  const [formRole, setFormRole] = useState<UserRole>("Sales Executive");
  const [formOfficeId, setFormOfficeId] = useState<string>(
    settings.offices?.[0]?.id || "off-1",
  );
  const [formTarget, setFormTarget] = useState("18");

  const [assignModalMember, setAssignModalMember] = useState<User | null>(null);
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [isAssigning, setIsAssigning] = useState(false);

  const [toggleTarget, setToggleTarget] = useState<User | null>(null);

  const memberStats = useMemo(() => {
    return teamMembers.map((member) => {
      const assigned = leads.filter((l) => l.assignedToId === member.id);
      const converted = assigned.filter((l) => l.status === "converted");
      const revenue = converted.reduce((sum, l) => sum + l.budget, 0);
      const convRate =
        assigned.length > 0 ? ((converted.length / assigned.length) * 100).toFixed(1) : "0.0";
      return {
        member,
        assignedCount: assigned.length,
        convertedCount: converted.length,
        revenue,
        convRate,
      };
    });
  }, [teamMembers, leads]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return memberStats.filter(({ member }) => {
      if (roleFilter !== "all" && member.role !== roleFilter) return false;
      if (
        q &&
        !member.name.toLowerCase().includes(q) &&
        !member.email.toLowerCase().includes(q) &&
        !member.department.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [memberStats, search, roleFilter]);

  const unassignedOrReassignableLeads = useMemo(() => {
    return [...leads]
      .filter((l) => l.status !== "converted" && l.status !== "lost")
      .sort((a, b) => (a.assignedToId === null ? -1 : b.assignedToId === null ? 1 : 0));
  }, [leads]);

  const activeCount = teamMembers.filter((m) => m.active).length;
  const unassignedCount = leads.filter((l) => !l.assignedToId).length;
  const totalConverted = leads.filter((l) => l.status === "converted").length;

  const openAddModal = () => {
    setEditingMember(null);
    setFormName("");
    setFormEmail("");
    setFormPassword("");
    setFormPhone("+91 98200 00000");
    setFormDept("Inside Sales");
    setFormRole("Sales Executive");
    setFormOfficeId(settings.offices?.[0]?.id || "off-1");
    setFormTarget("18");
    setMemberModalOpen(true);
  };

  const openEditModal = (member: User) => {
    setEditingMember(member);
    setFormName(member.name);
    setFormEmail(member.email);
    setFormPassword("");
    setFormPhone(member.phone);
    setFormDept(member.department);
    setFormRole(member.role);
    setFormOfficeId(member.officeId || settings.offices?.[0]?.id || "off-1");
    setFormTarget(String(member.monthlyTarget));
    setMemberModalOpen(true);
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formEmail.includes("@")) {
      toast({
        title: "Validation error",
        description: "Please provide a valid name and email address.",
        variant: "destructive",
      });
      return;
    }

    try {
      if (editingMember) {
        await updateTeamMember(editingMember.id, {
          name: formName.trim(),
          email: formEmail.trim(),
          phone: formPhone.trim(),
          department: formDept.trim(),
          role: formRole,
          officeId: formOfficeId,
          monthlyTarget: Math.max(1, Number(formTarget) || 15),
        });
        toast({ title: "Team member updated" });
      } else {
        if (formPassword.length < 6) {
          toast({
            title: "Password required",
            description: "Set an initial login password (at least 6 characters).",
            variant: "destructive",
          });
          return;
        }
        await addTeamMember({
          name: formName.trim(),
          email: formEmail.trim(),
          password: formPassword,
          phone: formPhone.trim(),
          department: formDept.trim(),
          role: formRole,
          officeId: formOfficeId,
          active: true,
          monthlyTarget: Math.max(1, Number(formTarget) || 15),
        });
        toast({ title: "Team member added", description: `${formName.trim()} can now sign in.` });
      }
      setMemberModalOpen(false);
    } catch (error) {
      toast({
        title: "Team action failed",
        description: error instanceof Error ? error.message : "Could not save team member.",
        variant: "destructive",
      });
    }
  };

  const handleConfirmAssign = async () => {
    if (!assignModalMember || selectedLeadIds.length === 0 || isAssigning) return;
    setIsAssigning(true);
    try {
      const assignedCount = await bulkAssignLeads(selectedLeadIds, assignModalMember.id);
      toast({
        title: "Leads assigned",
        description: `Assigned ${assignedCount} lead(s) to ${assignModalMember.name}.`,
      });
      setSelectedLeadIds([]);
      setAssignModalMember(null);
    } catch (error) {
      toast({
        title: "Lead assignment failed",
        description: error instanceof Error ? error.message : "Could not assign leads.",
        variant: "destructive",
      });
    } finally {
      setIsAssigning(false);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-[1440px] mx-auto space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Team Management</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Manage sales roles, monitor conversion performance, and distribute leads across reps.
          </p>
        </div>

        <Button
          disabled={!canManageTeam}
          onClick={openAddModal}
          className="bg-primary text-primary-foreground shadow-lg shadow-primary/20"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Team Member
        </Button>
      </div>

      {!canManageTeam && (
        <div className="bg-muted/40 border border-border/60 rounded-xl px-4 py-2.5 text-xs text-muted-foreground">
          Viewing in role-restricted mode. Only <strong className="text-foreground">Admin</strong> users
          can add, edit, or deactivate team members.
        </div>
      )}

      {isLoading ? (
        <StatCardsSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <Card className="glass-panel border-l-4 border-l-blue-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Members</CardTitle>
              <Users className="w-4 h-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">{teamMembers.length}</div>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-emerald-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Active Reps</CardTitle>
              <UserCheck className="w-4 h-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-emerald-400">{activeCount}</div>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-purple-500">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Conversions</CardTitle>
              <CheckCircle2 className="w-4 h-4 text-purple-500" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono">{totalConverted}</div>
            </CardContent>
          </Card>

          <Card className="glass-panel border-l-4 border-l-amber-500">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Unassigned Leads</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold font-mono text-amber-400">{unassignedCount}</div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="bg-card border border-border/60 rounded-xl shadow-xl overflow-hidden">
        <div className="p-4 border-b border-border/50 bg-muted/20 flex flex-col sm:flex-row gap-3 justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search team members..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-background/60 border-border/60 h-9"
            />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-[175px] bg-background/60 border-border/60 h-9 text-xs">
              <SelectValue placeholder="All Roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="Admin">Admin</SelectItem>
              <SelectItem value="Sales Manager">Sales Manager</SelectItem>
              <SelectItem value="Sales Executive">Sales Executive</SelectItem>
              <SelectItem value="Operations">Operations</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-x-auto">
          {isLoading ? (
            <TableSkeleton rows={6} />
          ) : (
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-muted/50 text-muted-foreground uppercase tracking-wider text-[11px] font-semibold">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Employee</th>
                  <th className="px-5 py-3.5 font-medium">Role</th>
                  <th className="px-5 py-3.5 font-medium">Department</th>
                  <th className="px-5 py-3.5 font-medium">Assigned Leads</th>
                  <th className="px-5 py-3.5 font-medium">Converted</th>
                  <th className="px-5 py-3.5 font-medium">Conv. Rate</th>
                  <th className="px-5 py-3.5 font-medium">Revenue</th>
                  <th className="px-5 py-3.5 font-medium">Status</th>
                  <th className="px-5 py-3.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {filteredMembers.map(({ member, assignedCount, convertedCount, revenue, convRate }) => (
                  <tr key={member.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold border ${member.avatarColor}`}
                        >
                          {getInitials(member.name)}
                        </span>
                        <div>
                          <p className="font-medium text-foreground">{member.name}</p>
                          <p className="text-xs text-muted-foreground">{member.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <RoleBadge role={member.role} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-muted-foreground">
                      <p className="text-foreground">{member.department}</p>
                      <p className="text-[11px]">
                        {settings.offices?.find((o) => o.id === (member.officeId || "off-1"))
                          ?.name || "Mumbai HQ"}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-sm">
                      {assignedCount}{" "}
                      <span className="text-xs text-muted-foreground">/ {member.monthlyTarget}</span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-sm text-emerald-400 font-semibold">
                      {convertedCount}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs">{convRate}%</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-foreground">
                      {formatCurrency(revenue, settings.currency)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={member.active}
                          disabled={!canManageTeam}
                          onCheckedChange={() => setToggleTarget(member)}
                          aria-label={`Toggle ${member.name} active status`}
                        />
                        <span
                          className={`text-xs ${
                            member.active ? "text-emerald-400" : "text-muted-foreground"
                          }`}
                        >
                          {member.active ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={
                            !canAssignLeads ||
                            !member.active ||
                            (member.role !== "Sales Executive" && member.role !== "Sales Manager")
                          }
                          onClick={() => {
                            setSelectedLeadIds([]);
                            setAssignModalMember(member);
                          }}
                          className="h-8 text-xs"
                          title={
                            member.role !== "Sales Executive" && member.role !== "Sales Manager"
                              ? "Only active Sales Executives and Sales Managers can be assigned leads"
                              : undefined
                          }
                        >
                          <UserPlus className="w-3.5 h-3.5 mr-1.5" />
                          Assign Leads
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={!canManageTeam}
                          onClick={() => openEditModal(member)}
                          className="h-8 w-8 text-muted-foreground hover:text-foreground"
                          title="Edit member"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Add / Edit Team Member Modal */}
      <Dialog open={memberModalOpen} onOpenChange={setMemberModalOpen}>
        <DialogContent className="bg-card border-border/60 sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>{editingMember ? "Edit Team Member" : "Add Team Member"}</DialogTitle>
            <DialogDescription>
              Configure user role, department, and monthly lead quota.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveMember} className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label htmlFor="tm-name">Full Name *</Label>
              <Input
                id="tm-name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g., Jordan Patel"
                className="bg-background/60"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tm-email">Work Email *</Label>
              <Input
                id="tm-email"
                type="email"
                disabled={Boolean(editingMember)}
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                placeholder="consultant@asltours.local"
                className="bg-background/60"
                required
              />
            </div>
            {!editingMember && (
              <div className="space-y-1.5">
                <Label htmlFor="tm-password">Initial Login Password *</Label>
                <Input
                  id="tm-password"
                  type="password"
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  className="bg-background/60 font-mono"
                  required
                />
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select value={formRole} onValueChange={(v) => setFormRole(v as UserRole)}>
                  <SelectTrigger className="bg-background/60">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Admin">Admin</SelectItem>
                    <SelectItem value="Sales Manager">Sales Manager</SelectItem>
                    <SelectItem value="Sales Executive">Sales Executive</SelectItem>
                    <SelectItem value="Operations">Operations</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tm-target">Monthly Target</Label>
                <Input
                  id="tm-target"
                  type="number"
                  min={1}
                  value={formTarget}
                  onChange={(e) => setFormTarget(e.target.value)}
                  className="bg-background/60 font-mono"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="tm-dept">Department</Label>
                <Input
                  id="tm-dept"
                  value={formDept}
                  onChange={(e) => setFormDept(e.target.value)}
                  className="bg-background/60"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Assigned Office</Label>
                <Select value={formOfficeId} onValueChange={setFormOfficeId}>
                  <SelectTrigger className="bg-background/60">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(settings.offices || []).map((o) => (
                      <SelectItem key={o.id} value={o.id}>
                        {o.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tm-phone">Phone</Label>
              <Input
                id="tm-phone"
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
                className="bg-background/60 font-mono text-xs"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setMemberModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editingMember ? "Save Changes" : "Add Member"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Leads Modal */}
      <Dialog
        open={Boolean(assignModalMember)}
        onOpenChange={(open) => {
          if (!open) setAssignModalMember(null);
        }}
      >
        <DialogContent className="bg-card border-border/60 sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>Assign Leads to {assignModalMember?.name}</DialogTitle>
            <DialogDescription>
              Select unassigned or active pipeline leads to assign to this representative.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-72 overflow-y-auto divide-y divide-border/40 border border-border/50 rounded-lg">
            {unassignedOrReassignableLeads.slice(0, 20).map((lead) => {
              const checked = selectedLeadIds.includes(lead.id);
              return (
                <label
                  key={lead.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-muted/20 cursor-pointer text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(v) =>
                        setSelectedLeadIds((prev) =>
                          v ? [...prev, lead.id] : prev.filter((id) => id !== lead.id),
                        )
                      }
                    />
                    <div className="min-w-0">
                      <p className="font-medium text-foreground truncate">{lead.name}</p>
                      <p className="text-muted-foreground truncate">
                        {lead.destination} • {lead.travelStartDate}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-muted-foreground shrink-0">
                    {lead.assignedToId ? "Reassign" : "Unassigned"}
                  </span>
                </label>
              );
            })}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setAssignModalMember(null)}
              disabled={isAssigning}
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmAssign}
              disabled={selectedLeadIds.length === 0 || isAssigning}
            >
              {isAssigning ? "Assigning..." : `Assign ${selectedLeadIds.length} Lead(s)`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Active/Inactive Confirmation */}
      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onOpenChange={(open) => {
          if (!open) setToggleTarget(null);
        }}
        title={`${toggleTarget?.active ? "Deactivate" : "Reactivate"} ${toggleTarget?.name}?`}
        description={
          toggleTarget?.active
            ? "Inactive users will not appear in new lead assignment dropdowns or be able to sign in."
            : "This member will regain workspace access and appear in active assignment lists."
        }
        confirmLabel={toggleTarget?.active ? "Deactivate" : "Activate"}
        destructive={Boolean(toggleTarget?.active)}
        onConfirm={async () => {
          if (toggleTarget) {
            try {
              await updateTeamMember(toggleTarget.id, { active: !toggleTarget.active });
              toast({
                title: `${toggleTarget.name} ${toggleTarget.active ? "deactivated" : "activated"}`,
              });
            } catch (error) {
              toast({
                title: "Action failed",
                description: error instanceof Error ? error.message : "Could not update member.",
                variant: "destructive",
              });
            }
          }
          setToggleTarget(null);
        }}
      />
    </div>
  );
}
