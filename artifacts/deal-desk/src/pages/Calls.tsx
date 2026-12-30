import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useListCalls } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PhoneCall, Calendar, Clock, ChevronRight } from "lucide-react";
import { format } from "date-fns";

export default function Calls() {
  const [location] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const prospectIdParam = searchParams.get("prospectId");
  const prospectId = prospectIdParam ? parseInt(prospectIdParam, 10) : undefined;

  const { data, isLoading } = useListCalls({ prospectId });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" data-testid="calls-title">Call History</h1>
          <p className="text-muted-foreground mt-1">Review past conversations and intelligence.</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Calls</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-0 divide-y divide-border">
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <div key={i} className="py-4"><Skeleton className="h-12 w-full" /></div>
              ))
            ) : data?.calls.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                No calls found.
              </div>
            ) : (
              data?.calls.map((call) => (
                <Link key={call.id} href={`/calls/${call.id}`} className="block group">
                  <div className="py-4 flex items-center justify-between hover:bg-muted/50 -mx-4 px-4 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className={`p-2 rounded-full ${call.status === 'completed' ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                        <PhoneCall className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="font-medium flex items-center gap-2">
                          {call.callType || "General Call"}
                          <Badge variant="outline" className="text-[10px] font-normal h-5">{call.status}</Badge>
                        </div>
                        <div className="text-sm text-muted-foreground flex items-center gap-3 mt-1">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {call.startedAt ? format(new Date(call.startedAt), 'MMM d, yyyy h:mm a') : (call.scheduledAt ? format(new Date(call.scheduledAt), 'MMM d, yyyy h:mm a') : 'Unknown')}
                          </span>
                          {call.durationSec && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" />
                              {Math.round(call.durationSec / 60)} min
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                </Link>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
