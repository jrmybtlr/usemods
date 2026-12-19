<template>
  <Example>
    <ExampleInputs>
      <FormInput
        v-model.number="number"
        label="Number"
        type="text" />
    </ExampleInputs>
    <ExampleCode :code="`convertLength(${number}, 'meter', 'foot')`" />
    <ExampleResult>
      {{ convertLength(number, 'meter', 'foot') }}
    </ExampleResult>
  </Example>
</template>

<script setup lang="ts">
import { convertLength } from 'usemods'

const number = ref(10)
</script>
