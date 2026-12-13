import React, { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, Moon, ShieldCheck, Sun, ArrowRight, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { DEMO_AUTH_CREDENTIALS } from "@/data/mockUsers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

export default function LoginPage() {
  const { isAuthenticated, login, rememberedEmail } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [email, setEmail] = useState(rememberedEmail || "admin@clearsightcrm.com");
  const [password, setPassword] = useState("Admin@123");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(Boolean(rememberedEmail));
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetSent, setResetSent] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid work email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setIsSubmitting(true);
    window.setTimeout(() => {
      const res = login(email, password, rememberMe);
      setIsSubmitting(false);

      if (!res.success) {
        setError(res.error || "Authentication failed.");
        return;
      }

      toast({
        title: `Welcome back, ${res.user?.name}`,
        description: `Signed in as ${res.user?.role}.`,
      });
      navigate("/", { replace: true });
    }, 280);
  };

  const handleDemoFill = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError("");
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim() || !resetEmail.includes("@")) {
      toast({
        title: "Invalid email",
        description: "Enter a valid email address to send a reset link.",
        variant: "destructive",
      });
      return;
    }
    setResetSent(true);
    toast({
      title: "Password reset simulated",
      description: `A simulated recovery email was queued for ${resetEmail}.`,
    });
  };

  return (
    <div className="min-h-screen w-full bg-background flex items-center justify-center p-4 relative overflow-hidden">
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={toggleTheme}
        className="fixed top-4 right-4 z-20 h-9 w-9 bg-card/80 border-border/60"
        aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      >
        {theme === "dark" ? (
          <Sun className="w-4 h-4 text-amber-400" />
        ) : (
          <Moon className="w-4 h-4 text-slate-700" />
        )}
      </Button>
      <div className="absolute top-0 right-0 w-[420px] h-[420px] bg-primary/10 rounded-full blur-3xl -translate-y-1/3 translate-x-1/4 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[360px] h-[360px] bg-blue-600/5 rounded-full blur-3xl translate-y-1/3 -translate-x-1/4 pointer-events-none" />

      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch relative z-10 animate-in fade-in duration-300">
        {/* Left Brand & Demo Credentials Panel */}
        <div className="lg:col-span-5 flex flex-col justify-between bg-card/60 border border-border/60 rounded-2xl p-6 md:p-8">
          <div>
            <div className="flex items-center gap-2.5 text-primary font-bold text-xl tracking-tight">
              {/* <div className="w-9 h-9 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center"> */}
                {/* <ShieldCheck className="w-5 h-5" /> */}
              {/* </div> */}
              <span>Travel CRM</span>
            </div>
            <h1 className="text-2xl font-bold text-foreground mt-6 leading-snug">
              Tour & Travel Agency CRM Operations
            </h1>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
              Manage holiday enquiries for Kashmir, Gulmarg, Pahalgam, Ladakh, Goa, Dubai & beyond —
              from Facebook & WhatsApp intake to quotations and confirmed bookings.
            </p>
          </div>

          <div className="mt-8 space-y-2.5">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
              Demo Role Credentials (Click to Fill)
            </p>
            {DEMO_AUTH_CREDENTIALS.map((cred) => {
              const selected = email.toLowerCase() === cred.email.toLowerCase();
              return (
                <button
                  key={cred.role}
                  type="button"
                  onClick={() => handleDemoFill(cred.email, cred.password)}
                  className={`w-full text-left p-3 rounded-xl border transition-all ${
                    selected
                      ? "bg-primary/10 border-primary/40"
                      : "bg-background/40 border-border/50 hover:border-primary/30 hover:bg-muted/20"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">{cred.label}</span>
                    <span className="text-[11px] font-mono text-primary">{cred.password}</span>
                  </div>
                  <p className="text-[11px] font-mono text-muted-foreground mt-0.5 truncate">
                    {cred.email}
                  </p>
                  <p className="text-[11px] text-muted-foreground/80 mt-1">{cred.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Login Form */}
        <Card className="lg:col-span-7 glass-panel border-border/60 rounded-2xl flex flex-col justify-center">
          <CardHeader className="space-y-1.5 pb-4">
            <CardTitle className="text-2xl font-bold tracking-tight">Sign in to workspace</CardTitle>
            <CardDescription>
              Frontend simulation authenticated via LocalStorage session state.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-xs text-red-400">
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="login-email">Work Email</Label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@clearsightcrm.com"
                    className="pl-9 bg-background/60 border-border/60 h-11"
                    autoComplete="email"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="login-password">Password</Label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(email);
                      setResetSent(false);
                      setForgotOpen(true);
                    }}
                    className="text-xs text-primary hover:underline font-medium"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="pl-9 pr-10 bg-background/60 border-border/60 h-11 font-mono text-sm"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="remember-me"
                    checked={rememberMe}
                    onCheckedChange={(checked) => setRememberMe(Boolean(checked))}
                  />
                  <Label htmlFor="remember-me" className="text-xs text-muted-foreground cursor-pointer">
                    Remember my email on this device
                  </Label>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 bg-primary text-primary-foreground shadow-lg shadow-primary/20 hover:shadow-primary/35 font-medium"
              >
                {isSubmitting ? (
                  "Signing in..."
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    Sign In to CRM
                    <ArrowRight className="w-4 h-4" />
                  </span>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Forgot Password Dialog */}
      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent className="bg-card border-border/60 sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Reset Password</DialogTitle>
            <DialogDescription>
              Simulated password recovery for the frontend CRM prototype.
            </DialogDescription>
          </DialogHeader>
          {resetSent ? (
            <div className="py-4 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <p className="text-sm text-foreground font-medium">Recovery instructions simulated</p>
              <p className="text-xs text-muted-foreground">
                Use the predefined demo passwords on the login screen (<span className="font-mono">Admin@123</span>,{" "}
                <span className="font-mono">Manager@123</span>, or <span className="font-mono">Exec@123</span>).
              </p>
              <Button onClick={() => setForgotOpen(false)} className="mt-2 w-full">
                Back to Login
              </Button>
            </div>
          ) : (
            <form onSubmit={handleForgotSubmit} className="space-y-4 mt-2">
              <div className="space-y-2">
                <Label htmlFor="reset-email">Account Email</Label>
                <Input
                  id="reset-email"
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="admin@clearsightcrm.com"
                  className="bg-background/60"
                  required
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setForgotOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Send Reset Link</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
