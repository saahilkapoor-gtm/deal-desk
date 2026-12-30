import { useState } from "react";
import { Link } from "wouter";
import { useListBattleCards, useCreateBattleCard, getListBattleCardsQueryKey, useListProspects } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useQueryClient } from "@tanstack/react-query";
import { Search, Plus, FileText, ChevronRight, CheckCircle2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { formatDistanceToNow } from "date-fns";

const formSchema = z.object({
  prospectId: z.coerce.number().min(1, "Select a prospect"),
  callType: z.enum(["discovery", "demo", "negotiation", "close", "renewal"]),
  goals: z.string().optional(),
});

export default function BattleCards() {
  const [search, setSearch] = useState("");
  const { data: battleCardsData, isLoading } = useListBattleCards({});
  const { data: prospectsData } = useListProspects({});
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const queryClient = useQueryClient();

  const createMutation = useCreateBattleCard({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListBattleCardsQueryKey() });
        setIsDialogOpen(false);
        form.reset();
      },
    },
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      prospectId: 0,
      callType: "discovery",
      goals: "",
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    createMutation.mutate({ 
      data: { 
        prospectId: values.prospectId, 
        callType: values.callType as any,
        goals: values.goals ? values.goals.split("\n").filter(Boolean) : [] 
      } 
    });
  }

  const filteredCards = battleCardsData?.battleCards.filter(card => 
    card.callType.toLowerCase().includes(search.toLowerCase()) || 
    (card as any).prospect?.fullName?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" data-testid="battle-cards-title">Battle Cards</h1>
          <p className="text-muted-foreground mt-1">Live objection handling and call intelligence.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="btn-new-battle-card">
              <Plus className="mr-2 h-4 w-4" />
              New Battle Card
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Create Battle Card</DialogTitle>
              <DialogDescription>
                Prepare a dynamic battle card for an upcoming conversation.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="prospectId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Prospect</FormLabel>
                      <Select 
                        onValueChange={(val) => field.onChange(parseInt(val, 10))} 
                        defaultValue={field.value ? field.value.toString() : ""}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a prospect" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {prospectsData?.prospects.map(p => (
                            <SelectItem key={p.id} value={p.id.toString()}>{p.fullName} - {p.company}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="callType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Call Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select call type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="discovery">Discovery</SelectItem>
                          <SelectItem value="demo">Demo</SelectItem>
                          <SelectItem value="negotiation">Negotiation</SelectItem>
                          <SelectItem value="close">Closing</SelectItem>
                          <SelectItem value="renewal">Renewal</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="goals"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Goals (one per line)</FormLabel>
                      <FormControl>
                        <textarea 
                          className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                          placeholder="Identify pain points&#10;Establish timeline"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit" disabled={createMutation.isPending} data-testid="btn-save-battle-card">
                    {createMutation.isPending ? "Creating..." : "Create Battle Card"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search battle cards..."
          className="pl-8"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          data-testid="input-search-battle-cards"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          [...Array(6)].map((_, i) => <Skeleton key={i} className="h-40 w-full rounded-xl" />)
        ) : filteredCards?.length === 0 ? (
          <div className="col-span-full py-12 text-center text-muted-foreground bg-muted/30 rounded-xl border border-dashed border-border">
            No battle cards found. Create your first one to prepare for a call.
          </div>
        ) : (
          filteredCards?.map((card) => (
            <Link key={card.id} href={`/battle-cards/${card.id}`} className="block group">
              <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-lg bg-primary/10 text-primary">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div>
                        <CardTitle className="text-base capitalize">{card.callType} Prep</CardTitle>
                        <CardDescription className="text-xs mt-0.5">
                           Card #{card.id}
                        </CardDescription>
                      </div>
                    </div>
                    {card.isActive && <Badge variant="default">Active</Badge>}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-xs text-muted-foreground mt-4">
                    <div className="flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {card.goals?.length || 0} Goals
                    </div>
                    {card.generatedAt ? (
                      <span>Generated {formatDistanceToNow(new Date(card.generatedAt), { addSuffix: true })}</span>
                    ) : (
                      <span>Draft</span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
