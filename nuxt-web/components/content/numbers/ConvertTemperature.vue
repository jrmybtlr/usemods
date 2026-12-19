<template>
  <Example>
    <ExampleInputs>
      <FormInput
        v-model.number="number"
        label="Number"
        type="text" />
    </ExampleInputs>
    <ExampleCode :code="`convertTemperature(${number}, 'celsius', 'fahrenheit')`" />
    <ExampleResult>
      {{ convertTemperature(number, 'celsius', 'fahrenheit') }}
    </ExampleResult>
  </Example>
</template>

<script setup lang="ts">
import { convertTemperature } from 'usemods'

const number = ref(20)
</script>
