TOOL_PROGRESS = [
    ("services/agent/agentMessageParts.ts", [
        (
            '  ok?: boolean\n'
            '  durationMs?: number\n'
            '}\n',
            '  ok?: boolean\n'
            '  durationMs?: number\n'
            '  progress?: string\n'
            '}\n',
        ),
    ]),
    ("schemas/agentApiSchema.ts", [
        (
            "    status: z.enum(['running', 'success', 'error']),\n",
            "    status: z.enum(['running', 'success', 'error']),\n"
            '    progress: z.string().optional(),\n',
        ),
    ]),
    ("services/agent/agentEventTransport.ts", [
        (
            "import { isApproval, toolAskOf } from '@/comfytv/toolAsk'\n",
            "import { isApproval, toolAskOf } from '@/comfytv/toolAsk'\n"
            "import { isRefusedTool } from '@/comfytv/toolProgress'\n",
        ),
        (
            '        part.name = event.data.tool_name\n',
            '        if (isRefusedTool(event.data.tool_name, event.data.status)) {\n'
            '          message.parts = message.parts.filter((other) => other !== part)\n'
            '          break\n'
            '        }\n'
            '        part.name = event.data.tool_name\n'
            '        part.progress = event.data.progress\n',
        ),
    ]),
    ("services/agent/agentActivityRows.ts", [
        (
            '  count: number\n'
            '  durationMs?: number\n'
            '}\n',
            '  count: number\n'
            '  durationMs?: number\n'
            '  progress?: string\n'
            '}\n',
        ),
        (
            '      previous.count += 1\n',
            '      previous.count += 1\n'
            '      previous.progress = part.progress ?? previous.progress\n',
        ),
        (
            '        count: 1,\n'
            '        durationMs: part.durationMs\n',
            '        count: 1,\n'
            '        durationMs: part.durationMs,\n'
            '        progress: part.progress\n',
        ),
    ]),
    ("components/agent/message/ActivityTrace.vue", [
        (
            "import { formatDurationCompact } from '../../../utils/formatDuration'\n",
            "import { formatDurationCompact } from '../../../utils/formatDuration'\n"
            "import { framesOf } from '@/comfytv/toolProgress'\n",
        ),
        (
            '${row.count}:${row.durationMs}`\n',
            '${row.count}:${row.durationMs}:${row.progress}`\n',
        ),
        (
            '            >×{{ row.count }}</span\n'
            '          >\n',
            '            >×{{ row.count }}</span\n'
            '          >\n'
            '          <span\n'
            '            v-if="framesOf(row.progress)"\n'
            '            class="mt-0.5 ml-auto shrink-0 text-xs/4 text-muted-foreground"\n'
            "            >{{ t('agent.toolFrame', framesOf(row.progress)!) }}</span\n"
            '          >\n',
        ),
    ]),
]
