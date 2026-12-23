<template>
  <Example>
    <ExampleInputs>
      <FormSelect
        v-model="format"
        label="Format">
        <option value="object">
          Object
        </option>
        <option value="string">
          String
        </option>
      </FormSelect>
    </ExampleInputs>
    <ExampleResult>{{ detectUrlParams (format) }}</ExampleResult>
  </Example>
</template>

<script setup lang="ts">
const format = ref<'object' | 'string'>('object')
</script>
