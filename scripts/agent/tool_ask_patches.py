ANSWERERS = [
    "components/agent/AgentPanel.vue",
    "components/agent/ConversationView.vue",
    "components/agent/message/AgentMessage.vue",
    "components/agent/message/AgentMessageGroup.vue",
    "components/agent/message/RunApprovalCard.vue",
    "composables/agent/useAgentSession.ts",
]

REPLACEMENTS = [
    ("services/agent/agentMessageParts.ts", [
        (
            "import type { TurnId } from '../../schemas/agentApiSchema'\n",
            "import type { ToolAsk } from '@/comfytv/toolAsk'\n"
            '\n'
            "import type { TurnId } from '../../schemas/agentApiSchema'\n",
        ),
        (
            '  workflowName?: string\n'
            '}\n',
            '  workflowName?: string\n'
            '  ask?: ToolAsk\n'
            '}\n',
        ),
    ]),
    ("services/agent/agentEventTransport.ts", [
        (
            "import { snapshotMessage } from './agentMessageParts'\n",
            "import { snapshotMessage } from './agentMessageParts'\n"
            "import { isApproval, toolAskOf } from '@/comfytv/toolAsk'\n",
        ),
        (
            "if (event.data.kind !== 'run_approval') return",
            'if (!isApproval(event.data.kind)) return',
        ),
        (
            '          workflowName: event.data.context?.workflow_name || undefined\n',
            '          workflowName: event.data.context?.workflow_name || undefined,\n'
            '          ask: toolAskOf(event.data)\n',
        ),
    ]),
    ("services/agent/agentTranscript.ts", [
        (
            "import { createAssistantMessage } from './agentMessageParts'\n",
            "import { createAssistantMessage } from './agentMessageParts'\n"
            "import { isApproval, toolAskOf } from '@/comfytv/toolAsk'\n",
        ),
        (
            "        row.pending_ask?.kind === 'run_approval'\n",
            '        row.pending_ask &&\n'
            '        isApproval(row.pending_ask.kind)\n',
        ),
        (
            '          workflowName: row.pending_ask.context?.workflow_name || undefined\n',
            '          workflowName: row.pending_ask.context?.workflow_name || undefined,\n'
            '          ask: toolAskOf(row.pending_ask)\n',
        ),
    ]),
    ("components/agent/message/AgentMessageGroup.vue", [
        (
            "import WorkSummary from './WorkSummary.vue'\n",
            "import WorkSummary from './WorkSummary.vue'\n"
            "import ToolAskCard from '@/comfytv/ToolAskCard.vue'\n",
        ),
        (
            '  <RunApprovalCard\n'
            '    v-else-if="group.kind === \'runApproval\'"\n',
            '  <ToolAskCard\n'
            '    v-else-if="group.kind === \'runApproval\' && group.part.ask"\n'
            '    :ask-id="group.part.askId"\n'
            '    :ask="group.part.ask"\n'
            '    :answering="answeringAskIds.has(group.part.askId)"\n'
            '    @answer="(askId, selection) => emit(\'answer\', askId, selection)"\n'
            '  />\n'
            '  <RunApprovalCard\n'
            '    v-else-if="group.kind === \'runApproval\'"\n',
        ),
    ]),
    ("AgentPanelRoot.vue", [
        (
            "import { agentBusy, newChatRequests } from '@/comfytv/actions'\n",
            "import { agentBusy, newChatRequests } from '@/comfytv/actions'\n"
            "import { loadToolTitles } from '@/comfytv/toolNames'\n",
        ),
        (
            '\n'
            'start()\n',
            '\n'
            'start()\n'
            'void loadToolTitles()\n',
        ),
    ]),
    ("composables/agent/useAgentSession.ts", [
        (
            '  function onRaw(raw: unknown): void {\n',
            '  function onRaw(raw: unknown): void {\n'
            '    if (ownedGeneration !== sessionGeneration) return\n',
        ),
    ]),
]
