<template>
  <NuxtRouteAnnouncer />
  <AppNavigationStatus />
  <NuxtLayout><NuxtPage :page-key="route => route.path"/></NuxtLayout>
</template>
