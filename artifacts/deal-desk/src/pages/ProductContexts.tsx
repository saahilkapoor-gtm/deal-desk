import { useState } from "react";
import { useListProductContexts, useCreateProductContext, getListProductContextsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, BookOpen, Search } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  productName: z.string().min(2, "Product name is required"),
  oneLiner: z.string().optional(),
  technicalDocs: z.string().optional(),
});

export default function ProductContexts() {
  const [search, setSearch] = useState("");
  const { data, isLoading } = useListProductContexts();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const createMutation = useCreateProductContext({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProductContextsQueryKey() });
        setIsDialogOpen(false);
        form.reset();
        toast({ title: "Product context created" });
      },
    },
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      productName: "",
      oneLiner: "",
      technicalDocs: "",
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    createMutation.mutate({ data: values });
  }

  const filteredContexts = data?.productContexts.filter(pc => 
    pc.productName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" data-testid="product-contexts-title">Product Contexts</h1>
          <p className="text-muted-foreground mt-1">Knowledge base fueling AI battle card generation.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="btn-new-product-context">
              <Plus className="mr-2 h-4 w-4" />
              New Product Context
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Add Product Context</DialogTitle>
              <DialogDescription>
                Provide context about a product for the AI to use during battle card generation.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="productName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Product Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Enterprise Core" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="oneLiner"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>One Liner</FormLabel>
                      <FormControl>
                        <Input placeholder="The all-in-one platform for enterprise teams" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="technicalDocs"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Technical Notes</FormLabel>
                      <FormControl>
                        <textarea 
                          className="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                          placeholder="Paste technical capabilities, constraints, or integrations here..."
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit" disabled={createMutation.isPending} data-testid="btn-save-product-context">
                    {createMutation.isPending ? "Saving..." : "Save Product Context"}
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
          placeholder="Search product contexts..."
          className="pl-8"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          [...Array(3)].map((_, i) => <Skeleton key={i} className="h-48 w-full rounded-xl" />)
        ) : filteredContexts?.length === 0 ? (
          <div className="col-span-full py-12 text-center text-muted-foreground bg-muted/30 rounded-xl border border-dashed border-border">
            No product contexts found.
          </div>
        ) : (
          filteredContexts?.map((pc) => (
            <Card key={pc.id} className="hover:border-primary/50 transition-colors h-full flex flex-col">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-secondary text-secondary-foreground">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{pc.productName}</CardTitle>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col">
                <div className="text-sm mb-4 line-clamp-2">
                  {pc.oneLiner || "No description provided."}
                </div>
                <div className="mt-auto pt-4 border-t text-xs text-muted-foreground flex justify-between items-center">
                  <span>Updated {formatDistanceToNow(new Date(pc.updatedAt), { addSuffix: true })}</span>
                  <Button variant="ghost" size="sm" className="h-8 text-primary">Edit</Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
