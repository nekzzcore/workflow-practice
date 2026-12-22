<script setup lang="ts">
const email=ref(''),password=ref(''),error=ref(''),pending=ref(false)
useSeoMeta({title:'Вход · WorkFlow',robots:'noindex'})
async function submit(){if(pending.value)return;pending.value=true;error.value='';try{await $fetch('/api/auth/login',{method:'POST',body:{email:email.value,password:password.value}});await navigateTo('/desk')}catch(e){error.value=readableError(e)}finally{pending.value=false}}
</script>
<template><div><PublicNav/><main><form class="card login" @submit.prevent="submit"><h1>Вход</h1><p class="muted">Используйте учебную учётную запись.</p><label for="email">Электронная почта</label><input id="email" v-model="email" type="email" autocomplete="username" required><label for="password">Пароль</label><input id="password" v-model="password" type="password" autocomplete="current-password" required><p v-if="error" role="alert" class="error">{{error}}</p><p><button :disabled="pending">Войти</button></p></form></main></div></template>
