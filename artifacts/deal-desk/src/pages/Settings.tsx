import { UserProfile } from "@clerk/react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useTheme } from "@/components/theme-provider";

export default function Settings() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="space-y-8 max-w-4xl pb-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight" data-testid="settings-title">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your account and preferences.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Appearance</CardTitle>
              <CardDescription>Customize how the app looks.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Dark Mode</Label>
                  <p className="text-xs text-muted-foreground">Toggle dark theme.</p>
                </div>
                <Switch 
                  checked={theme === "dark"} 
                  onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
                  data-testid="switch-theme"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Integration</CardTitle>
              <CardDescription>API settings and connections.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-sm text-muted-foreground p-3 bg-muted rounded-md border text-center">
                AI integrations are managed automatically via the environment.
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-2">
          <Card className="overflow-hidden border-0 shadow-none bg-transparent">
            <UserProfile 
              appearance={{
                elements: {
                  rootBox: "w-full shadow-sm rounded-xl border border-border bg-card",
                  card: "w-full shadow-none bg-transparent m-0",
                  navbar: "hidden",
                  navbarMobileMenuButton: "hidden",
                  headerTitle: "text-foreground",
                  headerSubtitle: "text-muted-foreground",
                  profileSectionTitleText: "text-foreground font-medium",
                  profileSectionPrimaryButton: "text-primary hover:bg-primary/10",
                  badge: "bg-secondary text-secondary-foreground border-border",
                  formButtonPrimary: "bg-primary text-primary-foreground hover:bg-primary/90",
                  formFieldInput: "bg-background border-input text-foreground",
                  formFieldLabel: "text-foreground",
                  dividerText: "text-muted-foreground",
                  dividerLine: "bg-border",
                }
              }}
              routing="hash"
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
