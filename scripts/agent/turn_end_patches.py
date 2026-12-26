TURN_END = [
    ("services/agent/agentMessageParts.ts", [
        (
            "import type { ToolAsk } from '@/comfytv/toolAsk'\n",
            "import type { StageLink } from '@/comfytv/stageLinks'\n"
            "import type { ToolAsk } from '@/comfytv/toolAsk'\n",
        ),
        (
            '  workedMs?: number\n'
            '}\n',
            '  workedMs?: number\n'
            '  stopped?: boolean\n'
            '  stages?: StageLink[]\n'
            '}\n',
        ),
    ]),
    ("schemas/agentApiSchema.ts", [
        (
            '    duration_ms: z.number().optional()\n'
            '  })\n'
            '  .passthrough()\n'
            '\n'
            'const zAgentActiveTabData',
            '    duration_ms: z.number().optional(),\n'
            '    stopped: z.boolean().optional(),\n'
            '    stages: z\n'
            '      .array(z.object({ uid: z.string(), title: z.string() }))\n'
            '      .optional()\n'
            '  })\n'
            '  .passthrough()\n'
            'export type AgentTurnEnd = Partial<z.infer<typeof zAgentMessageDoneData>>\n'
            '\n'
            'const zAgentActiveTabData',
        ),
    ]),
    ("services/agent/agentEventTransport.ts", [
        (
            "import type { AgentWsEvent } from '../../schemas/agentApiSchema'\n",
            "import type { AgentTurnEnd, AgentWsEvent } from '../../schemas/agentApiSchema'\n",
        ),
        (
            '  settle: (workedMs?: number) => void\n',
            '  settle: (end?: AgentTurnEnd) => void\n',
        ),
        (
            '        settle(event.data.duration_ms)\n',
            '        settle(event.data)\n',
        ),
        (
            '  function settle(workedMs?: number): void {\n',
            '  function settle(end?: AgentTurnEnd): void {\n',
        ),
        (
            '    message.workedMs = workedMs\n',
            '    message.workedMs = end?.duration_ms\n'
            '    message.stopped = end?.stopped\n'
            '    message.stages = end?.stages\n',
        ),
    ]),
    ("services/agent/agentTranscript.ts", [
        (
            '      message.streaming = false\n',
            '      message.streaming = false\n'
            "      message.stopped = row.status === 'interrupted'\n"
            '      message.stages = row.content?.stages as AssistantMessage[\'stages\']\n',
        ),
    ]),
    ("stores/agent/agentConversationStore.ts", [
        (
            '          transport.settle(event.data.duration_ms)\n',
            '          transport.settle(event.data)\n',
        ),
        (
            '        entry.transport.settle(event.data.duration_ms)\n',
            '        entry.transport.settle(event.data)\n',
        ),
    ]),
    ("components/agent/message/AgentMessage.vue", [
        (
            "import AgentMessageGroup from './AgentMessageGroup.vue'\n",
            "import StageLinks from '@/comfytv/StageLinks.vue'\n"
            "import AgentMessageGroup from './AgentMessageGroup.vue'\n",
        ),
        (
            '    <MessageFeedback\n',
            '    <p v-if="message.stopped" class="m-0 px-2 text-sm/5 text-muted-foreground">\n'
            "      {{ t('bot.aborted') }}\n"
            '    </p>\n'
            '    <StageLinks\n'
            '      v-if="!message.streaming && message.stages?.length"\n'
            '      :stages="message.stages"\n'
            '    />\n'
            '\n'
            '    <MessageFeedback\n',
        ),
    ]),
    ("components/agent/ConversationView.vue", [
        (
            "import { useIntersectionObserver } from '@vueuse/core'\n",
            "import { useIntersectionObserver, useResizeObserver } from '@vueuse/core'\n",
        ),
        (
            'function scrollToLatest(): void {\n'
            "  bottom.value?.scrollIntoView({ block: 'end' })\n"
            '}\n',
            'const content = ref<HTMLElement>()\n'
            'let following = true\n'
            'let lastTop = 0\n'
            'let lastHeight = 0\n'
            '\n'
            'function scrollToLatest(): void {\n'
            '  following = true\n'
            "  bottom.value?.scrollIntoView({ block: 'end' })\n"
            '}\n'
            '\n'
            'function onScroll(event: Event): void {\n'
            '  const { scrollTop, scrollHeight, clientHeight } =\n'
            '    event.currentTarget as HTMLElement\n'
            '  if (scrollHeight - clientHeight - scrollTop < FOLLOW_MARGIN) following = true\n'
            '  else if (scrollTop < lastTop && scrollHeight === lastHeight) following = false\n'
            '  lastTop = scrollTop\n'
            '}\n'
            '\n'
            'useResizeObserver(content, () => {\n'
            '  if (following) scrollToLatest()\n'
            '  lastHeight = content.value?.parentElement?.scrollHeight ?? 0\n'
            '})\n',
        ),
        (
            'const latestContentSignal = computed(() => {\n'
            '  const last = entries.at(-1)\n'
            "  if (!last || !('parts' in last)) return `${entries.length}`\n"
            '  const tail = last.parts.at(-1)\n'
            "  const tailText = tail && 'text' in tail ? tail.text.length : 0\n"
            '  const settled = last.parts.filter(\n'
            "    (part) => 'state' in part && part.state === 'done'\n"
            '  ).length\n'
            '  return `${entries.length}:${last.streaming}:${last.parts.length}:${settled}:${tailText}`\n'
            '})\n'
            '\n'
            'watch(\n'
            '  latestContentSignal,\n'
            '  async () => {\n'
            '    if (!atBottom.value) return\n'
            '    await nextTick()\n'
            '    scrollToLatest()\n'
            '  },\n'
            "  { flush: 'post' }\n"
            ')\n',
            'watch(\n'
            "  () => entries.findLast((entry) => entry.role === 'user')?.id,\n"
            '  () => scrollToLatest(),\n'
            "  { flush: 'post' }\n"
            ')\n',
        ),
        (
            "import { computed, nextTick, ref, watch } from 'vue'\n",
            "import { ref, watch } from 'vue'\n",
        ),
        (
            'const { t } = useI18n()\n',
            'const FOLLOW_MARGIN = 32\n'
            '\n'
            'const { t } = useI18n()\n',
        ),
        (
            '      <div ref="top" />\n'
            '      <div class="',
            '      <div ref="top" />\n'
            '      <div ref="content" class="',
        ),
        (
            "          'h-full overflow-y-auto',\n"
            "          !atTop && 'mask-t-from-[calc(100%-2rem)]',\n"
            "          !atBottom && 'mask-b-from-[calc(100%-2rem)]'\n"
            '        )\n'
            '      "\n',
            "          'h-full overflow-y-auto',\n"
            "          !atTop && 'mask-t-from-[calc(100%-2rem)]',\n"
            "          !atBottom && 'mask-b-from-[calc(100%-2rem)]'\n"
            '        )\n'
            '      "\n'
            '      @scroll="onScroll"\n',
        ),
    ]),
]
