WORKED_TIME = [
    ("services/agent/agentMessageParts.ts", [
        (
            '  thinkingText?: string\n'
            '}\n',
            '  thinkingText?: string\n'
            '  workedMs?: number\n'
            '}\n',
        ),
    ]),
    ("services/agent/agentEventTransport.ts", [
        (
            '  settle: () => void\n',
            '  settle: (workedMs?: number) => void\n',
        ),
        (
            '        settle()\n'
            '        return\n',
            '        settle(event.data.duration_ms)\n'
            '        return\n',
        ),
        (
            '  function settle(): void {\n'
            '    if (settled) return\n'
            '    settled = true\n',
            '  function settle(workedMs?: number): void {\n'
            '    if (settled) return\n'
            '    settled = true\n'
            '    message.workedMs = workedMs\n',
        ),
    ]),
    ("services/agent/agentActivityRows.ts", [
        (
            '\n'
            'export function totalDurationMs(parts: readonly ActivityPart[]): number {\n'
            '  return parts.reduce((total, part) => total + (part.durationMs ?? 0), 0)\n'
            '}\n',
            '',
        ),
    ]),
    ("schemas/agentApiSchema.ts", [
        (
            '    usage: zAgentUsage.nullish().catch(undefined)\n',
            '    usage: zAgentUsage.nullish().catch(undefined),\n'
            '    duration_ms: z.number().optional()\n',
        ),
    ]),
    ("stores/agent/agentConversationStore.ts", [
        (
            '          transport.settle()\n'
            '          clearActive()\n',
            '          transport.settle(event.data.duration_ms)\n'
            '          clearActive()\n',
        ),
        (
            '        entry.transport.settle()\n'
            '        entry.settled = true\n',
            '        entry.transport.settle(event.data.duration_ms)\n'
            '        entry.settled = true\n',
        ),
    ]),
    ("components/agent/message/WorkSummary.vue", [
        (
            "import { totalDurationMs } from '../../../services/agent/agentActivityRows'\n",
            '',
        ),
        (
            'const { parts } = defineProps<{ parts: readonly ActivityPart[] }>()\n',
            'const { parts, workedMs = 0 } = defineProps<{\n'
            '  parts: readonly ActivityPart[]\n'
            '  workedMs?: number\n'
            '}>()\n',
        ),
        (
            'const totalMs = computed(() => totalDurationMs(parts))\n'
            '\n',
            '',
        ),
        (
            "  if (totalMs.value <= 0) return t('agent.worked')\n"
            '  if (totalMs.value < MS_PER_MINUTE)\n',
            "  if (workedMs <= 0) return t('agent.worked')\n"
            '  if (workedMs < MS_PER_MINUTE)\n',
        ),
        (
            'tenthsOfSecond(totalMs.value)',
            'tenthsOfSecond(workedMs)',
        ),
        (
            'splitMinutes(totalMs.value)',
            'splitMinutes(workedMs)',
        ),
    ]),
    ("components/agent/message/AgentMessageGroup.vue", [
        (
            '  activityParts: readonly ActivityPart[]\n',
            '  activityParts: readonly ActivityPart[]\n'
            '  workedMs?: number\n',
        ),
        (
            '    <WorkSummary v-else :parts="activityParts" />\n',
            '    <WorkSummary v-else :parts="activityParts" :worked-ms="workedMs" />\n',
        ),
    ]),
    ("components/agent/message/AgentMessage.vue", [
        (
            '        :activity-parts="activityParts"\n',
            '        :activity-parts="activityParts"\n'
            '        :worked-ms="message.workedMs"\n',
        ),
    ]),
]
