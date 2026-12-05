<template>
  <Field :label="t('d3.color')">
    <div class="d3-color">
      <input type="color" :value="value" @input="set(read($event), true)" @blur="set(read($event))">
      <label class="d3-hex"><span>#</span>
        <TextField :value="value.replace(/^#/, '').toUpperCase()" @change="hex" />
      </label>
    </div>
  </Field>
</template>

<script setup lang="ts">
import { t } from '@/director3d/host/i18n'
import { patchSelected } from '@/director3d/edit'
import type { Character, Prop } from '@/director3d/model'
import { Field, TextField } from '@/director3d/panels/fields'

const props = defineProps<{ kind: 'character' | 'prop'; value: string }>()

const read = (e: Event) => (e.target as HTMLInputElement).value

const set = (color: string, transient = false) => patchSelected<Character | Prop>(props.kind, () => ({ color }), transient)

function hex(v: string) {
  if (/^#?[0-9a-f]{3}([0-9a-f]{3})?$/i.test(v)) set(`#${v.replace(/^#/, '')}`)
}
</script>
