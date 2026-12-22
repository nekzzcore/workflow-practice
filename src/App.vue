<script setup>
import {ref, nextTick, onMounted, onBeforeUnmount, watch} from 'vue'
import NotificationItem from './components/NotificationItem.vue'
import Icon from './components/Icon.vue'
import {categories} from './categories'
import {request} from './api'
const user=ref(null), username=ref('demo'),password=ref('demo-pulse'),authBusy=ref(false),authError=ref('')
const view=ref(location.hash==='#settings'?'settings':'inbox'),status=ref('all'),category=ref('all'),items=ref([]),unread=ref(0),hasMore=ref(false),page=ref(1),total=ref(0)
const dialogRef=ref(null),
 settings=ref({}),loading=ref(false),moreLoading=ref(false),busy=ref(false),error=ref(''),notice=ref(''),object=ref(null),objectError=ref(''),objectLoading=ref(false),selected=ref(null)
let generation=0,objectGeneration=0
function onHash(){const hash=location.hash;if(hash.startsWith('#object/')){if(!user.value)return;const objectId=decodeURIComponent(hash.slice(8));if(selected.value?.objectId!==objectId)void openObject({objectId,title:'Связанный объект'},false);return}if(selected.value){objectGeneration++;selected.value=null}view.value=hash==='#settings'?'settings':'inbox'}
function navigate(next){location.hash=next==='settings'?'settings':'inbox';view.value=next}
function setDemo(name){username.value=name;password.value=name==='guest'?'guest-pulse':'demo-pulse'}
async function login(){authBusy.value=true;authError.value='';try{const data=await request('/session','POST',{username:username.value,password:password.value});user.value=data.user;password.value='';status.value='all';category.value='all';await refresh()}catch(e){authError.value=e.message}finally{authBusy.value=false}}
async function logout(){authBusy.value=true;try{await request('/session','DELETE');generation++;objectGeneration++;selected.value=null;user.value=null;items.value=[];settings.value={};unread.value=0;setDemo('demo')}catch(e){error.value=e.message}finally{authBusy.value=false}}
async function refresh(){await Promise.all([load(),loadSettings()])}
async function load(append=false){
 if(!user.value)return
 const id=++generation, requested=append?page.value+1:1
 if(append)moreLoading.value=true;else loading.value=true
 error.value=''
 try{const data=await request('/notifications?'+new URLSearchParams({category:category.value,status:status.value,page:requested}))
 if(id!==generation)return
 items.value=append?[...items.value,...data.items]:data.items;page.value=data.page;hasMore.value=data.hasMore;total.value=data.total;unread.value=data.unread
 }catch(e){if(id===generation)error.value=e.message}
 finally{if(id===generation){loading.value=false;moreLoading.value=false}}
}
async function loadSettings(){try{const data=await request('/settings');settings.value=data.settings}catch(e){error.value=e.message}}
async function mark(id){busy.value=true;error.value='';try{const data=await request('/notifications/'+id+'/read','PATCH');unread.value=data.unread;notice.value='Уведомление прочитано';await load()}catch(e){error.value=e.message}finally{busy.value=false}}
async function markAll(){busy.value=true;error.value='';try{const data=await request('/notifications/read-all','PATCH');unread.value=data.unread;notice.value='Все уведомления отмечены прочитанными';await load()}catch(e){error.value=e.message}finally{busy.value=false}}
async function toggle(key){busy.value=true;error.value='';try{const data=await request('/settings','PATCH',{category:key,enabled:!settings.value[key]});settings.value=data.settings;notice.value='Настройки сохранены'}catch(e){error.value=e.message}finally{busy.value=false}}
async function openObject(item,changeHash=true){const id=++objectGeneration;selected.value=item;object.value=null;objectError.value='';objectLoading.value=true;if(changeHash)location.hash='object/'+encodeURIComponent(item.objectId);await nextTick();dialogRef.value?.focus();try{const data=await request('/objects/'+item.objectId);if(id===objectGeneration)object.value=data.object}catch(e){if(id===objectGeneration)objectError.value=e.message}finally{if(id===objectGeneration)objectLoading.value=false}}
function closeObject(){objectGeneration++;selected.value=null;location.hash=view.value==='settings'?'settings':'inbox'}
function keydown(e){if(e.key==='Escape'&&selected.value)closeObject();if(e.key==='Tab'&&selected.value){const controls=dialogRef.value?.querySelectorAll('button:not(:disabled)');if(!controls?.length)return;const first=controls[0],last=controls[controls.length-1];if(e.shiftKey&&(document.activeElement===first||document.activeElement===dialogRef.value)){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}}
watch([category,status],()=>{if(user.value)void load()})
watch(view,()=>{notice.value='';error.value='';if(user.value){if(view.value==='settings')void loadSettings();else void load()}})
onMounted(async()=>{window.addEventListener('hashchange',onHash);window.addEventListener('keydown',keydown);try{const data=await request('/session');user.value=data.user;await refresh();onHash()}catch(e){if(e.status!==401)authError.value=e.message}})
onBeforeUnmount(()=>{window.removeEventListener('hashchange',onHash);window.removeEventListener('keydown',keydown)})
</script>
<template>
 <div v-if="!user" class="login-wrap"><section class="login-card">
  <div class="brand"><span class="logo">P</span><strong>pulse<span>.</span></strong></div><p class="eyebrow">Рабочее пространство</p><h1>Будьте в курсе</h1><p>Войдите в центр уведомлений. Для демонстрации доступны два изолированных тестовых аккаунта.</p>
  <form @submit.prevent="login"><label>Логин<input v-model="username" autocomplete="username" required></label><label>Пароль<input v-model="password" type="password" autocomplete="current-password" required></label><p v-if="authError" class="error" role="alert">{{authError}}</p><button class="primary" :disabled="authBusy">{{authBusy?'Вход…':'Войти'}}</button></form>
  <div class="demo-switch"><button @click="setDemo('demo')">Основной демо</button><button @click="setDemo('guest')">Второй аккаунт</button></div><small>Демо-данные. Реальные учётные записи не используются.</small>
 </section></div>
 <div v-else class="app">
  <aside><div class="brand"><span class="logo">P</span><strong>pulse<span>.</span></strong></div><div class="side-label">РАБОЧЕЕ ПРОСТРАНСТВО</div>
   <nav aria-label="Основная навигация"><button :class="{active:view==='inbox'}" @click="navigate('inbox')"><Icon name="bell"/> Уведомления <b v-if="unread" class="nav-count">{{unread}}</b></button><button :class="{active:view==='settings'}" @click="navigate('settings')"><Icon name="settings"/> Настройки</button></nav>
   <div class="side-bottom"><div class="avatar">{{user==='demo'?'Д':'Г'}}</div><div><strong>{{user==='demo'?'Демо-пользователь':'Гость'}}</strong><small>Тестовый аккаунт</small></div><button class="logout" @click="logout" aria-label="Выйти" :disabled="authBusy"><Icon name="logout"/></button></div>
  </aside>
  <div class="workspace"><header class="topbar"><span>Рабочее пространство <i>/</i> {{view==='inbox'?'Уведомления':'Настройки'}}</span><span class="status-chip"><span></span> Демо-среда</span></header>
   <main>
    <div class="page-heading"><div><p class="eyebrow">Ваши события</p><h1>{{view==='inbox'?'Центр уведомлений':'Настройки уведомлений'}}</h1><p>{{view==='inbox'?'Все важные обновления и события в одном месте.':'Выберите, какие события хотите получать в будущем.'}}</p></div><button v-if="view==='inbox'" class="secondary" :disabled="busy||!unread" @click="markAll">✓ Отметить все прочитанными</button></div>
    <div v-if="notice" role="status" class="notice">{{notice}}<button @click="notice=''" aria-label="Закрыть сообщение">×</button></div>
    <div v-if="error" role="alert" class="error">{{error}} <button class="text-btn" @click="view==='inbox'?load():loadSettings()">Повторить</button></div>
    <template v-if="view==='inbox'">
     <section class="stats"><div><span class="stat-icon"><Icon name="bell"/></span><div><small>Непрочитанные</small><strong data-testid="unread">{{unread}}</strong></div></div><div><span class="stat-icon green">✓</span><div><small>Все события</small><strong>{{total}}<small v-if="category!=='all'||status!=='all'"> в фильтре</small></strong></div></div></section>
     <section class="panel"><div class="filters"><div class="tabs" aria-label="Статус прочтения"><button :aria-pressed="status==='all'" @click="status='all'">Все</button><button :aria-pressed="status==='unread'" @click="status='unread'">Непрочитанные <b>{{unread}}</b></button></div><label class="select-label">Категория<select v-model="category"><option value="all">Все категории</option><option v-for="c in categories" :key="c.key" :value="c.key">{{c.label}}</option></select></label></div>
      <div v-if="loading" class="empty" role="status">Загрузка уведомлений…</div>
      <div v-else-if="!items.length&&!error" class="empty"><span>✓</span><h2>Здесь пока пусто</h2><p>Нет уведомлений по выбранным фильтрам.</p><button v-if="status!=='all'||category!=='all'" class="secondary" @click="status='all';category='all'">Сбросить фильтры</button></div>
      <NotificationItem v-else v-for="item in items" :key="item.id" :item="item" :busy="busy" @read="mark" @open="openObject"/>
      <div v-if="hasMore&&!loading" class="pagination"><span>Показано {{items.length}} из {{total}}</span><button class="secondary" :disabled="moreLoading" @click="load(true)">{{moreLoading?'Загрузка…':'Показать ещё'}}</button></div>
     </section>
    </template>
    <section v-else class="panel settings"><h2>Категории уведомлений</h2><p>Отключение категории влияет только на будущие события. Уже полученные уведомления сохраняются.</p><div v-if="!Object.keys(settings).length&&!error" class="empty" role="status">Загрузка настроек…</div><div v-for="c in categories" :key="c.key" class="setting-row"><span :class="['category-icon',c.key]"><Icon :name="c.key"/></span><div><h3>{{c.label}}</h3><p>{{c.description}}</p></div><button v-if="c.key in settings" class="switch" type="button" role="switch" :aria-checked="settings[c.key]" :aria-label="c.label" :disabled="busy" @click="toggle(c.key)"><span></span></button></div></section>
   </main>
  </div>
  <div v-if="selected" class="overlay" @click.self="closeObject"><section class="dialog" ref="dialogRef" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><button class="close" @click="closeObject" aria-label="Закрыть">×</button><p class="eyebrow">Связанный раздел</p><h2 id="dialog-title">{{object?.title||selected.title}}</h2><p v-if="objectLoading" role="status">Загрузка…</p><p v-else-if="objectError" role="alert" class="error">{{objectError}}</p><p v-else>{{object?.description}}</p><button class="primary" @click="closeObject">Вернуться к уведомлениям</button></section></div>
 </div>
</template>
