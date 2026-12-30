import { useGetDashboardStats, useGetDashboardUpcomingCalls, useGetDashboardRecentCalls } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PhoneCall, Users, Flame, Clock } from "lucide-react";
import { format } from "date-fns";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: upcoming, isLoading: upcomingLoading } = useGetDashboardUpcomingCalls();
  const { data: recent, isLoading: recentLoading } = useGetDashboardRecentCalls({ limit: 5 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight" data-testid="dashboard-title">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Pipeline health and upcoming operations.</p>
      </div>

      {statsLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 w-full rounded-xl" />)}
        </div>
      ) : stats ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <MetricCard title="Total Prospects" value={stats.totalProspects} icon={Users} trend="+2 from last week" />
          <MetricCard title="Calls This Week" value={stats.callsThisWeek} icon={PhoneCall} trend="Active" />
          <MetricCard title="Hot Deals" value={stats.hotDeals} icon={Flame} className="text-orange-500" />
          <MetricCard title="Avg Call Duration" value={`${Math.round(stats.avgCallDurationSec / 60)} min`} icon={Clock} />
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="col-span-1 shadow-sm border-muted">
          <CardHeader>
            <CardTitle className="text-lg">Upcoming Calls</CardTitle>
            <CardDescription>Scheduled operations requiring attention.</CardDescription>
          </CardHeader>
          <CardContent>
            {upcomingLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : upcoming?.calls?.length ? (
              <div className="space-y-4">
                {upcoming.calls.map(call => (
                  <div key={call.id} className="flex items-center justify-between border-b border-border pb-4 last:border-0 last:pb-0" data-testid={`upcoming-call-${call.id}`}>
                    <div>
                      <p className="font-medium">{call.prospect?.fullName || "Unknown Prospect"}</p>
                      <p className="text-sm text-muted-foreground">{call.scheduledAt ? format(new Date(call.scheduledAt), 'MMM d, h:mm a') : 'TBD'} • {call.callType}</p>
                    </div>
                    <Badge variant={call.battleCardStatus === 'ready' ? 'default' : 'secondary'}>
                      {call.battleCardStatus === 'ready' ? 'Card Ready' : 'Prep Needed'}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-muted-foreground text-sm">No upcoming calls scheduled.</div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-1 shadow-sm border-muted">
          <CardHeader>
            <CardTitle className="text-lg">Recent Outcomes</CardTitle>
            <CardDescription>Latest call summaries and intelligence.</CardDescription>
          </CardHeader>
          <CardContent>
            {recentLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : recent?.calls?.length ? (
              <div className="space-y-4">
                {recent.calls.map(call => (
                  <div key={call.id} className="flex flex-col gap-1 border-b border-border pb-4 last:border-0 last:pb-0" data-testid={`recent-call-${call.id}`}>
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-sm">{call.prospect?.fullName}</p>
                      <Badge variant="outline" className={cnSentiment(call.postCallSummary?.sentiment)}>{call.postCallSummary?.sentiment || "Pending"}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{call.postCallSummary?.oneLineVerdict || "Summary pending generation..."}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-muted-foreground text-sm">No recent calls to display.</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function MetricCard({ title, value, icon: Icon, trend, className }: any) {
  return (
    <Card className="shadow-sm border-muted" data-testid={`metric-${title.replace(/\s+/g, '-').toLowerCase()}`}>
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className={`h-4 w-4 text-muted-foreground ${className || ''}`} />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {trend && <p className="text-xs text-muted-foreground mt-1">{trend}</p>}
      </CardContent>
    </Card>
  );
}

function cnSentiment(sentiment?: string | null) {
  switch (sentiment) {
    case 'hot': return 'border-orange-500 text-orange-600 bg-orange-50 dark:bg-orange-950/20';
    case 'warm': return 'border-yellow-500 text-yellow-600 bg-yellow-50 dark:bg-yellow-950/20';
    case 'cool': return 'border-blue-500 text-blue-600 bg-blue-50 dark:bg-blue-950/20';
    case 'cold': return 'border-slate-500 text-slate-600 bg-slate-50 dark:bg-slate-900/20';
    default: return 'border-border text-muted-foreground';
  }
}
