import { useParams, Link } from "wouter";
import { useGetBattleCard, getGetBattleCardQueryKey, useUpdateBattleCard } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useQueryClient } from "@tanstack/react-query";
import { FileText, Sparkles, ChevronRight, Target, MessageSquare, ShieldAlert, Crosshair, Users, Edit3 } from "lucide-react";
import { format } from "date-fns";
import { useState } from "react";
import { customFetch } from "@workspace/api-client-react/custom-fetch";
import { useToast } from "@/hooks/use-toast";

export default function BattleCardDetail() {
  const { id } = useParams();
  const cardId = parseInt(id || "0", 10);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState(false);
  
  const { data: card, isLoading } = useGetBattleCard(cardId, {
    query: {
      enabled: !!cardId,
      queryKey: getGetBattleCardQueryKey(cardId)
    }
  });

  const updateMutation = useUpdateBattleCard({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetBattleCardQueryKey(cardId) });
        toast({ title: "Battle card updated" });
      }
    }
  });

  const toggleActive = () => {
    if (!card) return;
    updateMutation.mutate({
      id: cardId,
      data: { isActive: !card.isActive }
    });
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      await customFetch(`/api/battle-cards/${cardId}/generate`, {
        method: "POST"
      });
      queryClient.invalidateQueries({ queryKey: getGetBattleCardQueryKey(cardId) });
      toast({ title: "Battle card generated successfully!" });
    } catch (err) {
      toast({ title: "Failed to generate battle card", variant: "destructive" });
    } finally {
      setIsGenerating(false);
    }
  };

  if (isLoading) {
    return <div className="space-y-6">
      <Skeleton className="h-32 w-full" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    </div>;
  }

  if (!card) {
    return <div>Battle Card not found</div>;
  }

  const isGenerated = !!card.generatedAt;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold tracking-tight capitalize" data-testid={`battle-card-title-${card.id}`}>
              {card.callType} Battle Card
            </h1>
            <Badge variant={card.isActive ? "default" : "secondary"}>
              {card.isActive ? "Active" : "Inactive"}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-muted-foreground text-sm">
            <span>For Prospect #{card.prospectId}</span>
            {card.generatedAt && (
              <span>Generated on {format(new Date(card.generatedAt), 'MMM d, yyyy h:mm a')}</span>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={toggleActive}>
            {card.isActive ? "Mark Inactive" : "Mark Active"}
          </Button>
          <Button onClick={handleGenerate} disabled={isGenerating} className="gap-2">
            <Sparkles className="h-4 w-4" />
            {isGenerating ? "Generating..." : (isGenerated ? "Regenerate with AI" : "Generate with AI")}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-lg flex items-center gap-2">
                <Target className="h-5 w-5 text-primary" /> Call Goals
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              {card.goals && card.goals.length > 0 ? (
                <ul className="space-y-2">
                  {card.goals.map((goal, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm">
                      <div className="min-w-2 mt-1.5 h-2 rounded-full bg-primary" />
                      <span>{goal}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">No specific goals defined.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-lg flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-orange-500" /> Expected Objections
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              {card.expectedObjections && Array.isArray(card.expectedObjections) && card.expectedObjections.length > 0 ? (
                <div className="space-y-4">
                  {(card.expectedObjections as any[]).map((obj, idx) => (
                    <div key={idx} className="p-4 rounded-lg border bg-muted/20">
                      <div className="font-medium text-orange-700 dark:text-orange-400 mb-2 flex items-start gap-2">
                        <MessageSquare className="h-4 w-4 shrink-0 mt-0.5" />
                        "{obj.objection}"
                      </div>
                      <div className="text-sm pl-6 border-l-2 border-primary/30 py-1 my-2">
                        {obj.rebuttal}
                      </div>
                      {obj.sources && obj.sources.length > 0 && (
                        <div className="text-xs text-muted-foreground mt-3 pl-6">
                          Sources: {obj.sources.join(", ")}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {isGenerated ? "No specific objections anticipated." : "Generate this card to anticipate objections."}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-lg flex items-center gap-2">
                <Crosshair className="h-5 w-5 text-blue-500" /> Competitor Positioning
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              {card.competitorPositioning ? (
                <div className="space-y-4">
                  <p className="text-sm">{(card.competitorPositioning as any).summary}</p>
                  {((card.competitorPositioning as any).competitors || []).map((comp: any, idx: number) => (
                    <div key={idx} className="p-3 bg-muted/30 rounded-lg border">
                      <div className="font-semibold mb-1">{comp.name}</div>
                      <div className="text-sm text-muted-foreground">{comp.ourAdvantage}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {isGenerated ? "No competitor data provided." : "Generate this card to analyze competitors."}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-lg flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-green-500" /> Talking Points
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              {card.talkingPoints && card.talkingPoints.length > 0 ? (
                <ul className="space-y-3">
                  {card.talkingPoints.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm">
                      <div className="min-w-1.5 mt-1.5 h-1.5 rounded-full bg-green-500 shrink-0" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">Generate card to view talking points.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-lg flex items-center gap-2">
                <Target className="h-5 w-5 text-purple-500" /> Qualifying Questions
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              {card.qualifyingQuestions && card.qualifyingQuestions.length > 0 ? (
                <ul className="space-y-3">
                  {card.qualifyingQuestions.map((q, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm">
                      <span className="font-bold text-purple-500 shrink-0">Q.</span>
                      <span>{q}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">Generate card to view qualifying questions.</p>
              )}
            </CardContent>
          </Card>

          {card.customNotes && (
            <Card>
              <CardHeader className="pb-3 border-b">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Edit3 className="h-5 w-5 text-muted-foreground" /> Custom Notes
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="text-sm whitespace-pre-wrap">{card.customNotes}</div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
