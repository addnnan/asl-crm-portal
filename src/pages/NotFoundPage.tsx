import { Link } from "react-router-dom";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="min-h-[80vh] w-full flex items-center justify-center p-6">
      <Card className="w-full max-w-md glass-panel border-border/60">
        <CardContent className="pt-6 space-y-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="h-7 w-7 text-red-400 shrink-0" />
            <h1 className="text-2xl font-bold text-foreground">404 — Page Not Found</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            The CRM route you requested does not exist or has moved.
          </p>
          <Button asChild variant="outline" className="w-full">
            <Link to="/">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Return to Dashboard
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
