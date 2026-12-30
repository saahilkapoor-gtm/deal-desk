import { useParams, Link } from "wouter";
import { useGetCall, getGetCallQueryKey, useSummarizeCall } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useQueryClient } from "@tanstack/react-query";
import { Sparkles, Clock, Calendar, PhoneCall, User, CheckCircle2, AlertTriangle, FileText } from "lucide-react";
import { format } from "date-fns";

export default function CallDetail() {
  const { id } = useParams();
  const callId = parseInt(id || "0", 10);
  const queryClient = useQueryClient();
  
  const { data: call, isLoading } = useGetCall(callId, {
    query: {
      enabled: !!callId,
      queryKey: getGetCallQueryKey(callId)
    }
  });

  const summarizeMutation = useSummarizeCall({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCallQueryKey(callId) });
      }
    }
  });

  if (isLoading) {
    return <div className="space-y-6">
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-96 w-full" />
    </div>;
  }

  if (!call) {
    return <div>Call not found</div>;
  }

  const handleGenerateSummary = () => {
    summarizeMutation.mutate({ id: callId });
  };

  const summary = call.postCallSummary;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold tracking-tight" data-testid={`call-title-${call.id}`}>
              {call.callType || "General Call"}
            </h1>
            <Badge variant="outline">{call.status}</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-muted-foreground text-sm">
            {call.prospect && (
              <Link href={`/prospects/${call.prospect.id}`} className="flex items-center gap-1 hover:text-primary transition-colors">
                <User className="h-3.5 w-3.5" /> {call.prospect.fullName}
              </Link>
            )}
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" /> 
              {call.startedAt ? format(new Date(call.startedAt), 'MMM d, yyyy h:mm a') : 'No date'}
            </span>
            {call.durationSec && (
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" /> {Math.round(call.durationSec / 60)} min
              </span>
            )}
          </div>
        </div>
      </div>

      {!summary ? (
        <Card className="border-dashed border-2 bg-muted/20">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Sparkles className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Post-Call Intelligence</h3>
            <p className="text-muted-foreground max-w-md mb-6">
              Generate AI-powered insights, MEDDIC scoring, and action items from the call transcript.
            </p>
            <Button 
              onClick={handleGenerateSummary} 
              disabled={summarizeMutation.isPending || !call.transcriptText}
              data-testid="btn-generate-summary"
            >
              {summarizeMutation.isPending ? "Analyzing Transcript..." : "Generate Summary"}
            </Button>
            {!call.transcriptText && (
              <p className="text-xs text-destructive mt-4">No transcript available for analysis.</p>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader className="pb-3 border-b">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" /> AI Summary
                  </CardTitle>
                  {summary.sentiment && (
                    <Badge className={cnSentiment(summary.sentiment)} variant="outline">
                      {summary.sentiment.toUpperCase()}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <p className="text-lg font-medium leading-relaxed mb-6">
                  {summary.oneLineVerdict || "No verdict available."}
                </p>
                
                <div className="space-y-4">
                  <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Next Steps</h4>
                  <p className="text-sm">{summary.nextSteps || "None recorded."}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">MEDDIC Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                {summary.meddicFill ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {Object.entries(summary.meddicFill as Record<string, any>).map(([key, value]) => (
                      <div key={key} className="p-3 bg-muted/30 rounded-lg border">
                        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                          {key.replace(/([A-Z])/g, ' $1').trim()}
                        </div>
                        <div className="text-sm">{String(value) || "Not identified"}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No MEDDIC data available.</p>
                )}
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">SPIN Framework</CardTitle>
              </CardHeader>
              <CardContent>
                {summary.spinUsage ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {Object.entries(summary.spinUsage as Record<string, any>).map(([key, value]) => (
                      <div key={key} className="p-3 bg-muted/30 rounded-lg border">
                        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                          {key}
                        </div>
                        <div className="text-sm">{String(value) || "-"}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No SPIN data available.</p>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500" /> Action Items
                </CardTitle>
              </CardHeader>
              <CardContent>
                {summary.actionItems && Array.isArray(summary.actionItems) && summary.actionItems.length > 0 ? (
                  <ul className="space-y-3">
                    {(summary.actionItems as any[]).map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm">
                        <div className="min-w-2 mt-1.5 h-2 rounded-full bg-primary" />
                        <div>
                          <span className="font-medium">{item.owner || "Team"}: </span>
                          <span>{item.action}</span>
                          {item.dueDate && <div className="text-xs text-muted-foreground mt-0.5">Due: {item.dueDate}</div>}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">No action items identified.</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-orange-500" /> Risk Factors
                </CardTitle>
              </CardHeader>
              <CardContent>
                {summary.riskFactors && Array.isArray(summary.riskFactors) && summary.riskFactors.length > 0 ? (
                  <ul className="space-y-2">
                    {(summary.riskFactors as string[]).map((risk, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-orange-700 dark:text-orange-400">
                        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                        <span>{risk}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">No critical risks identified.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
      
      {call.transcriptText && (
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <FileText className="h-5 w-5 text-muted-foreground" /> Transcript
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-96 overflow-y-auto p-4 bg-muted/20 border rounded-lg text-sm font-mono whitespace-pre-wrap">
              {call.transcriptText}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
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
