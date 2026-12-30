import { useParams, Link } from "wouter";
import { useGetProspect, getGetProspectQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PhoneCall, Building, Linkedin, Calendar, Play, FileText, ChevronRight } from "lucide-react";
import { format } from "date-fns";

export default function ProspectDetail() {
  const { id } = useParams();
  const prospectId = parseInt(id || "0", 10);
  
  const { data: prospect, isLoading } = useGetProspect(prospectId, {
    query: {
      enabled: !!prospectId,
      queryKey: getGetProspectQueryKey(prospectId)
    }
  });

  if (isLoading) {
    return <div className="space-y-6">
      <Skeleton className="h-32 w-full" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    </div>;
  }

  if (!prospect) {
    return <div>Prospect not found</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold tracking-tight" data-testid={`prospect-name-${prospect.id}`}>{prospect.fullName}</h1>
            <Badge variant="secondary" className="text-xs">{prospect.totalCalls} Calls</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-muted-foreground text-sm">
            {prospect.title && <span>{prospect.title}</span>}
            {prospect.company && (
              <span className="flex items-center gap-1"><Building className="h-3.5 w-3.5" /> {prospect.company}</span>
            )}
            {prospect.linkedInUrl && (
              <a href={prospect.linkedInUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-primary transition-colors">
                <Linkedin className="h-3.5 w-3.5" /> LinkedIn
              </a>
            )}
          </div>
        </div>
        
        <Button size="lg" className="font-semibold" data-testid="btn-start-call">
          <Play className="mr-2 h-4 w-4" /> Start Live Call
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Call History</CardTitle>
                <CardDescription>Past and scheduled conversations</CardDescription>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href={`/calls?prospectId=${prospect.id}`}>View All</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {prospect.calls && prospect.calls.length > 0 ? (
                <div className="space-y-4">
                  {prospect.calls.map(call => (
                    <Link key={call.id} href={`/calls/${call.id}`} className="block">
                      <div className="flex items-center justify-between p-3 rounded-lg border border-border hover:border-primary/50 bg-card hover:bg-accent/50 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-full ${call.status === 'completed' ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                            <PhoneCall className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="font-medium text-sm">{call.callType || "General Call"}</div>
                            <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                              <Calendar className="h-3 w-3" />
                              {call.startedAt ? format(new Date(call.startedAt), 'MMM d, yyyy') : 'Unknown date'}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge variant={call.status === 'completed' ? 'outline' : 'secondary'}>{call.status}</Badge>
                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground text-sm border border-dashed rounded-lg">
                  No calls recorded yet.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Battle Cards</CardTitle>
              </div>
              <Button variant="ghost" size="icon" asChild>
                <Link href={`/battle-cards?prospectId=${prospect.id}`}>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {prospect.battleCards && prospect.battleCards.length > 0 ? (
                <div className="space-y-3">
                  {prospect.battleCards.map(card => (
                    <Link key={card.id} href={`/battle-cards/${card.id}`} className="block">
                      <div className="p-3 border rounded-md hover:border-primary/50 transition-colors flex items-center justify-between group">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                          <span className="text-sm font-medium capitalize">{card.callType} Prep</span>
                        </div>
                        {card.isActive && <Badge variant="default" className="text-[10px] h-4 px-1.5">Active</Badge>}
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-muted-foreground text-sm border border-dashed rounded-lg">
                  No battle cards generated.
                  <Button variant="link" size="sm" className="block w-full mt-2" asChild>
                    <Link href={`/battle-cards`}>Create One</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
          
          {prospect.customerProfileText && (
            <Card>
              <CardHeader>
                <CardTitle>Customer Profile</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{prospect.customerProfileText}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
