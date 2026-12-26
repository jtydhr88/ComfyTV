QUESTIONS = [
    ("services/agent/agentMessageParts.ts", [
        (
            "import type { ToolAsk } from '@/comfytv/toolAsk'\n",
            "import type { QuestionAsk } from '@/comfytv/questionAsk'\n"
            "import type { ToolAsk } from '@/comfytv/toolAsk'\n",
        ),
        (
            '  ask?: ToolAsk\n'
            '}\n',
            '  ask?: ToolAsk\n'
            '  question?: QuestionAsk\n'
            '}\n'
            '\n'
            'export interface AskRecordPart {\n'
            "  type: 'askRecord'\n"
            '  prompt: string\n'
            '  status: string\n'
            '  answer: string\n'
            '}\n',
        ),
        (
            '  | RunApprovalPart\n',
            '  | RunApprovalPart\n'
            '  | AskRecordPart\n',
        ),
    ]),
    ("services/agent/agentEventTransport.ts", [
        (
            "import { isApproval, toolAskOf } from '@/comfytv/toolAsk'\n",
            "import { questionOf, settleAsk } from '@/comfytv/questionAsk'\n"
            "import { toolAskOf } from '@/comfytv/toolAsk'\n",
        ),
        (
            '        if (!isApproval(event.data.kind)) return\n',
            '',
        ),
        (
            '          ask: toolAskOf(event.data)\n',
            '          ask: toolAskOf(event.data),\n'
            '          question: questionOf(event.data)\n',
        ),
        (
            '        message.parts = message.parts.filter(\n'
            '          (part) =>\n'
            "            part.type !== 'runApproval' || part.askId !== event.data.ask_id\n"
            '        )\n',
            '        message.parts = settleAsk(\n'
            '          message.parts,\n'
            '          event.data.ask_id,\n'
            '          event.data\n'
            '        )\n',
        ),
    ]),
    ("services/agent/agentTranscript.ts", [
        (
            "import { isApproval, toolAskOf } from '@/comfytv/toolAsk'\n",
            "import { questionOf, spokenParts } from '@/comfytv/questionAsk'\n"
            "import { toolAskOf } from '@/comfytv/toolAsk'\n",
        ),
        (
            '      if (text)\n'
            '        message.parts = [\n'
            '          ...message.parts,\n'
            "          { type: 'text', text, state: 'done' }\n"
            '        ]\n'
            '      if (\n'
            "        row.status === 'streaming' &&\n"
            '        row.pending_ask &&\n'
            '        isApproval(row.pending_ask.kind)\n'
            '      ) {\n'
            '        message.parts.push({\n'
            "          type: 'runApproval',\n"
            '          askId: row.pending_ask.ask_id,\n'
            '          workflowId: row.pending_ask.context?.workflow_id || undefined,\n'
            '          workflowName: row.pending_ask.context?.workflow_name || undefined,\n'
            '          ask: toolAskOf(row.pending_ask)\n'
            '        })\n',
            '      message.parts = [\n'
            '        ...message.parts,\n'
            '        ...spokenParts(text, row.content?.blocks)\n'
            '      ]\n'
            "      if (row.status === 'streaming') {\n"
            '        if (row.pending_ask)\n'
            '          message.parts.push({\n'
            "            type: 'runApproval',\n"
            '            askId: row.pending_ask.ask_id,\n'
            '            workflowId: row.pending_ask.context?.workflow_id || undefined,\n'
            '            workflowName:\n'
            '              row.pending_ask.context?.workflow_name || undefined,\n'
            '            ask: toolAskOf(row.pending_ask),\n'
            '            question: questionOf(row.pending_ask)\n'
            '          })\n',
        ),
    ]),
    ("services/agent/agentRestClient.ts", [
        (
            '    askId: string,\n'
            '    selected: string[]\n'
            '  ): Promise<AgentAnswerAccepted> {\n',
            '    askId: string,\n'
            '    selected: string[],\n'
            "    otherText = ''\n"
            '  ): Promise<AgentAnswerAccepted> {\n',
        ),
        (
            "      jsonInit('POST', { selected }),\n",
            "      jsonInit('POST', { selected, other_text: otherText }),\n",
        ),
    ]),
    ("schemas/agentApiSchema.ts", [
        (
            '      selected: z.array(z.string()).nullable()\n',
            '      selected: z.array(z.string()).nullable(),\n'
            '      other_text: z.string().optional()\n',
        ),
    ]),
    ("stores/agent/agentConversationStore.ts", [
        (
            "import { normalizeAgentTranscript } from '../../services/agent/agentTranscript'\n",
            "import { normalizeAgentTranscript } from '../../services/agent/agentTranscript'\n"
            "import { settleAsk } from '@/comfytv/questionAsk'\n",
        ),
        (
            '    function dropAsk(askId: string): void {\n',
            '    function dropAsk(\n'
            '      askId: string,\n'
            '      outcome?: Parameters<typeof settleAsk>[2]\n'
            '    ): void {\n',
        ),
        (
            '          message.parts = message.parts.filter(\n'
            "            (part) => part.type !== 'runApproval' || part.askId !== askId\n"
            '          )\n',
            '          message.parts = settleAsk(message.parts, askId, outcome)\n',
        ),
        (
            "      if (event.type === 'agent_ask_resolved') dropAsk(event.data.ask_id)\n",
            "      if (event.type === 'agent_ask_resolved')\n"
            '        dropAsk(event.data.ask_id, event.data)\n',
        ),
        (
            '      backgroundTurns.delete(threadId.value)\n',
            '      backgroundTurns.delete(threadId.value)\n'
            '      if (liveMessage !== null && activeTurnId.value === entry.messageId) {\n'
            '        entry.message.id = liveMessage.id\n'
            '        messages.value[activeIndex.value] = entry.message\n'
            '        transport = entry.transport\n'
            '        liveMessage = entry.message\n'
            '        if (entry.settled) clearActive()\n'
            '        return\n'
            '      }\n',
        ),
    ]),
    ("composables/agent/useAgentSession.ts", [
        (
            "import { serializeWorkflowReferences } from '../../utils/workflowReferenceText'\n",
            "import { serializeWorkflowReferences } from '../../utils/workflowReferenceText'\n"
            "import { replyArgs } from '@/comfytv/questionAsk'\n",
        ),
        (
            '      await rest.answerAsk(currentThreadId, askId, [selection])\n',
            '      await rest.answerAsk(currentThreadId, askId, ...replyArgs(selection))\n',
        ),
        (
            '      if (generation !== loadGeneration) return false\n'
            '      recordSendError(error, text)\n',
            '      if (generation !== loadGeneration) return false\n'
            '      if (error instanceof AgentApiError && error.status === 409) {\n'
            '        await hydrateFromServer(threadAtSend)\n'
            '        return false\n'
            '      }\n'
            '      recordSendError(error, text)\n',
        ),
        (
            '        if (error.status === 409) return\n',
            '        if (error.status === 409) {\n'
            '          if (conversationStore.activeTurnId !== turnId) return\n'
            "          promptEditState.value = { phase: 'idle' }\n"
            '          await hydrateFromServer(threadId)\n'
            '          return\n'
            '        }\n',
        ),
        (
            '    if (live) {\n'
            '      everLive = true\n',
            '    if (live) {\n'
            '      if (dropped && conversationStore.threadId !== null)\n'
            '        void hydrateFromServer(conversationStore.threadId)\n'
            '      dropped = false\n'
            '      everLive = true\n',
        ),
        (
            '    if (!everLive) return\n',
            '    if (!everLive) return\n'
            '    dropped = true\n',
        ),
        (
            '  let everLive = false\n',
            '  let everLive = false\n'
            '  let dropped = false\n',
        ),
    ]),
    ("components/agent/message/agentMessageGroup.ts", [
        (
            'import type {\n'
            '  NoticePart,\n',
            'import type {\n'
            '  AskRecordPart,\n'
            '  NoticePart,\n',
        ),
        (
            "  | { kind: 'runApproval'; part: RunApprovalPart }\n",
            "  | { kind: 'runApproval'; part: RunApprovalPart }\n"
            "  | { kind: 'askRecord'; part: AskRecordPart }\n",
        ),
    ]),
    ("components/agent/message/AgentMessage.vue", [
        (
            "    } else if (part.type === 'paywall') {\n",
            "    } else if (part.type === 'askRecord') {\n"
            "      out.push({ kind: 'askRecord', part })\n"
            "    } else if (part.type === 'paywall') {\n",
        ),
    ]),
    ("components/agent/message/AgentMessageGroup.vue", [
        (
            "import ToolAskCard from '@/comfytv/ToolAskCard.vue'\n",
            "import AskRecord from '@/comfytv/AskRecord.vue'\n"
            "import QuestionAskCard from '@/comfytv/QuestionAskCard.vue'\n"
            "import ToolAskCard from '@/comfytv/ToolAskCard.vue'\n",
        ),
        (
            '  <ToolAskCard\n',
            "  <AskRecord v-else-if=\"group.kind === 'askRecord'\" :part=\"group.part\" />\n"
            '  <QuestionAskCard\n'
            '    v-else-if="group.kind === \'runApproval\' && group.part.question"\n'
            '    :key="group.part.askId"\n'
            '    :ask-id="group.part.askId"\n'
            '    :question="group.part.question"\n'
            '    :answering="answeringAskIds.has(group.part.askId)"\n'
            '    @answer="(askId, selection) => emit(\'answer\', askId, selection)"\n'
            '  />\n'
            '  <ToolAskCard\n',
        ),
    ]),
]
