<script setup lang="ts">import {articles} from '../../../shared/articles';usePublicSeo('Статьи','База знаний о WorkFlow.','/articles')</script>
<template><div><PublicNav/><main><h1>База знаний</h1><article v-for="a in articles" :key="a.slug" class="card"><h2><NuxtLink :prefetch="false" :to="'/articles/'+a.slug">{{a.title}}</NuxtLink></h2>{{a.description}}</article></main></div></template>
