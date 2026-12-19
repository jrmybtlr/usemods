<template>
  <Example>
    <ExampleInputs>
      <FormInput
        v-model.number="number"
        label="Number"
        type="text" />
    </ExampleInputs>
    <ExampleCode :code="`convertSpeed(${number}, 'kilometer-per-hour', 'mile-per-hour')`" />
    <ExampleResult>
      {{ convertSpeed(number, 'kilometer-per-hour', 'mile-per-hour') }}
    </ExampleResult>
  </Example>
</template>

<script setup lang="ts">
import { convertSpeed } from 'usemods'

const number = ref(100)
</script>
