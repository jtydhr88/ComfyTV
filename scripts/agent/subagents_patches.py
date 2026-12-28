SUBAGENTS = [
    ("components/agent/Composer.vue", [
        (
            "import SkillSlashMenu from '../../../shell/SkillSlashMenu.vue'\n",
            "import SkillSlashMenu from '../../../shell/SkillSlashMenu.vue'\n"
            "import SubagentsSwitch from '../../../shell/SubagentsSwitch.vue'\n",
        ),
        (
            '      <div class="flex items-center justify-between px-3 py-2">\n',
            '      <SubagentsSwitch />\n'
            '      <div class="flex items-center justify-between px-3 py-2">\n',
        ),
    ]),
    ("services/agent/agentRestClient.ts", [
        (
            "import { api } from '@/scripts/api'\n",
            "import { api } from '@/scripts/api'\n"
            "import { subagentsOn } from '@/comfytv/subagents'\n",
        ),
        (
            '    if (req.draft !== undefined) body.draft = req.draft\n',
            '    if (req.draft !== undefined) body.draft = req.draft\n'
            '    body.subagents = subagentsOn.value\n',
        ),
    ]),
    ("components/agent/message/ActivityTrace.vue", [
        (
            "import { framesOf } from '@/comfytv/toolProgress'\n",
            "import { framesOf, subAgentLines } from '@/comfytv/toolProgress'\n",
        ),
        (
            '      <div class="flex min-w-0 flex-1 items-start gap-2 pb-3">\n',
            '      <div\n'
            '        :class="\n'
            '          cn(\n'
            "            'flex min-w-0 flex-1 items-start gap-2 pb-3',\n"
            "            row.kind === 'tool' && subAgentLines(row.name, row.progress).length > 0 && 'flex-wrap'\n"
            '          )\n'
            '        "\n'
            '      >\n',
        ),
        (
            '            >×{{ row.count }}</span\n'
            '          >\n',
            '            >×{{ row.count }}</span\n'
            '          >\n'
            '          <ul\n'
            '            v-if="subAgentLines(row.name, row.progress).length"\n'
            '            class="order-last flex basis-full flex-col gap-1"\n'
            '          >\n'
            '            <li\n'
            '              v-for="(line, i) in subAgentLines(row.name, row.progress)"\n'
            '              :key="i"\n'
            '              class="line-clamp-2 text-xs/4 text-muted-foreground"\n'
            '            >\n'
            '              {{ line }}\n'
            '            </li>\n'
            '          </ul>\n',
        ),
    ]),
]
