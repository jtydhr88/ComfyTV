<script setup lang="ts">
import { cn } from '@comfyorg/tailwind-utils'

import type { ActivityPart } from '../../../services/agent/agentMessageParts'
import type {
  AgentPaywallAction,
  AgentPaywallPresentation
} from '../../../services/agent/agentPaywallPresentation'
import ActivityTrace from './ActivityTrace.vue'
import AgentPaywallCard from './AgentPaywallCard.vue'
import MarkdownStream from './MarkdownStream.vue'
import RunApprovalCard from './RunApprovalCard.vue'
import TabLinkCard from './TabLinkCard.vue'
import type { AgentMessageGroup } from './agentMessageGroup'
import WorkSummary from './WorkSummary.vue'
import AskRecord from '@agent/comfytv/AskRecord.vue'
import QuestionAskCard from '@agent/comfytv/QuestionAskCard.vue'
import ToolAskCard from '@agent/comfytv/ToolAskCard.vue'

const { group } = defineProps<{
  group: AgentMessageGroup
  streaming: boolean
  activityParts: readonly ActivityPart[]
  workedMs?: number
  answeringAskIds: ReadonlySet<string>
  paywallPresentation: AgentPaywallPresentation
}>()

const emit = defineEmits<{
  answer: [askId: string, selection: import('@agent/comfytv/questionAsk').AskReply]
  openWorkflow: [workflowId: string, workflowName?: string]
  paywallAction: [action: AgentPaywallAction]
}>()
</script>

<template>
  <MarkdownStream v-if="group.kind === 'text'" :text="group.part.text" />
  <template v-else-if="group.kind === 'trace'">
    <ActivityTrace v-if="streaming" :parts="activityParts" live />
    <WorkSummary v-else :parts="activityParts" :worked-ms="workedMs" />
  </template>
  <div
    v-else-if="group.kind === 'tabLinks'"
    role="group"
    class="ctv:flex ctv:flex-col ctv:gap-1"
  >
    <TabLinkCard
      v-for="(link, linkIndex) in group.parts"
      :key="linkIndex"
      :workflow-id="link.workflowId"
      :locator-id="link.locatorId"
      :name="link.name"
    />
  </div>
  <AskRecord v-else-if="group.kind === 'askRecord'" :part="group.part" />
  <QuestionAskCard
    v-else-if="group.kind === 'runApproval' && group.part.question"
    :key="group.part.askId"
    :ask-id="group.part.askId"
    :question="group.part.question"
    :answering="answeringAskIds.has(group.part.askId)"
    @answer="(askId, selection) => emit('answer', askId, selection)"
  />
  <ToolAskCard
    v-else-if="group.kind === 'runApproval' && group.part.ask"
    :ask-id="group.part.askId"
    :ask="group.part.ask"
    :answering="answeringAskIds.has(group.part.askId)"
    @answer="(askId, selection) => emit('answer', askId, selection)"
  />
  <RunApprovalCard
    v-else-if="group.kind === 'runApproval'"
    :part="group.part"
    :answering="answeringAskIds.has(group.part.askId)"
    @answer="(askId, selection) => emit('answer', askId, selection)"
    @open-workflow="
      (workflowId, workflowName) =>
        emit('openWorkflow', workflowId, workflowName)
    "
  />
  <AgentPaywallCard
    v-else-if="group.kind === 'paywall'"
    :presentation="paywallPresentation"
    :message="group.part.message"
    @paywall-action="emit('paywallAction', $event)"
  />
  <div
    v-else
    :role="group.part.level === 'error' ? 'alert' : 'status'"
    :class="
      cn(
        'ctv:flex ctv:items-start ctv:gap-2 ctv:rounded-xl ctv:border ctv:px-3 ctv:py-2 ctv:text-sm',
        group.part.level === 'error'
          ? 'ctv:border-destructive-background/40 ctv:text-destructive-background'
          : 'ctv:border-component-node-border ctv:text-muted-foreground'
      )
    "
  >
    <span class="ctv:mt-0.5 ctv:icon-[lucide--triangle-alert] ctv:size-4 ctv:shrink-0" />
    <span class="ctv:flex ctv:flex-col ctv:gap-0.5">
      <span>{{ group.part.text }}</span>
      <span
        v-if="group.part.retryAfterSeconds !== undefined"
        class="ctv:text-xs ctv:text-muted-foreground"
      >
        {{
          $t('agent.retryAfterSeconds', {
            seconds: group.part.retryAfterSeconds
          })
        }}
      </span>
    </span>
  </div>
</template>
