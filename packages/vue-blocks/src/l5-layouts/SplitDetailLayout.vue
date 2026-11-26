<template>
  <div class="grid grid-cols-12 gap-6">
    <div class="col-span-12 lg:col-span-4">
      <slot name="aside" />
    </div>
    <div class="col-span-12 lg:col-span-8">
      <slot name="main" />
    </div>
  </div>
</template>
