"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { apiGetWorkflow, apiGetWorkflowRuns } from "@/lib/api/endpoints";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ArrowLeft, Zap, Terminal, RefreshCw, FileCode } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"

export default function WorkflowDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const workflowId = params.id as string;

  const workflowQuery = useQuery({
    queryKey: ["workflow", workflowId],
    queryFn: () => apiGetWorkflow(workflowId),
    enabled: !!workflowId,
  });

  const runsQuery = useQuery({
    queryKey: ["workflow-runs", workflowId],
    queryFn: () => apiGetWorkflowRuns(workflowId),
    enabled: !!workflowId,
    refetchInterval: 5000,
  });

  const workflow = workflowQuery.data;
  const runs = runsQuery.data || [];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
            className="h-8 w-8 p-0 text-stone-500 hover:text-stone-900 "
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-stone-900 font-mono">
                {workflow?.name || "Workflow Pipeline"}
              </h1>
              {workflow && (
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-mono font-semibold ${
                    workflow.is_active
                      ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                      : "bg-stone-100 text-stone-500 border border-stone-200"
                  }`}
                >
                  {workflow.is_active ? "ACTIVE" : "DISABLED"}
                </span>
              )}
            </div>
            <p className="text-xs font-mono text-stone-500">
              Trigger: <span className="text-emerald-700 font-semibold">{workflow?.trigger}</span> • Created {workflow ? formatDate(workflow.created_at) : ""}
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            workflowQuery.refetch();
            runsQuery.refetch();
          }}
          className="border-stone-200 bg-card hover:bg-stone-100 text-stone-700 text-xs"
        >
          <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
          Refresh Runs
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Definition Card */}
        <Card className="border-stone-200 bg-card lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-stone-900 flex items-center gap-2">
              <FileCode className="h-4 w-4 text-emerald-700" />
              Workflow Pipeline JSON
            </CardTitle>
            <CardDescription className="text-xs text-stone-500">
              Trigger parameters and downstream action steps
            </CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="rounded-md bg-stone-50 p-3 text-[11px] font-mono text-stone-800 overflow-x-auto border border-stone-200 leading-relaxed">
              {JSON.stringify(workflow?.definition || {}, null, 2)}
            </pre>
          </CardContent>
        </Card>

        {/* Right: Execution Runs Table */}
        <Card className="border-stone-200 bg-card lg:col-span-2 overflow-hidden">
          <CardHeader className="border-b border-stone-200 pb-3 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-sm font-semibold text-stone-900 flex items-center gap-2">
                <Terminal className="h-4 w-4 text-emerald-700" />
                Execution History & Runs
              </CardTitle>
              <CardDescription className="text-xs text-stone-500">
                Live trace of event triggers and output states
              </CardDescription>
            </div>
            <span className="text-xs font-mono text-stone-500">
              {runs.length} runs executed
            </span>
          </CardHeader>

          <CardContent className="p-0">
            {runsQuery.isLoading ? (
              <div className="flex items-center justify-center py-16 text-stone-500 gap-2">
                <Spinner className="h-5 w-5 animate-spin text-emerald-600" />
                <span className="text-xs font-mono">Loading run history...</span>
              </div>
            ) : runs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center text-stone-500">
                <Zap className="h-8 w-8 stroke-1 text-stone-400 mb-2" />
                <p className="text-sm font-medium text-stone-700">No execution traces yet</p>
                <p className="text-xs text-stone-500 max-w-xs mt-1">
                  Runs will appear here once incoming platform events trigger this pipeline.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="border-b border-stone-200 bg-stone-50 text-stone-600">
                    <tr>
                      <th className="px-4 py-3 font-medium">RUN ID</th>
                      <th className="px-4 py-3 font-medium">STATUS</th>
                      <th className="px-4 py-3 font-medium">TRIGGER PAYLOAD</th>
                      <th className="px-4 py-3 font-medium">EXECUTED AT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {runs.map((run) => (
                      <tr key={run.id} className="hover:bg-stone-50">
                        <td className="px-4 py-3 font-semibold text-stone-900">
                          #{run.id.slice(0, 8)}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={run.status} />
                        </td>
                        <td className="px-4 py-3 text-stone-600 text-[10px] max-w-xs truncate">
                          <code className="rounded bg-stone-100 px-1.5 py-0.5 text-stone-800 border border-stone-200">
                            {JSON.stringify(run.trigger_payload)}
                          </code>
                          {run.error && (
                            <p className="text-red-600 text-[10px] mt-1 line-clamp-1">
                              Err: {run.error}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-stone-500 text-[11px]">
                          {formatDate(run.started_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
