<script setup>
import {computed} from 'vue'
import {categoryByKey} from '../categories'
import Icon from './Icon.vue'
const props=defineProps({item:{type:Object,required:true},busy:Boolean})
defineEmits(['read','open'])
const category=computed(()=>categoryByKey(props.item.category))
const date=computed(()=>new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(props.item.createdAt)))
</script>
<template>
 <article :class="['notification',{'is-new':!item.read}]">
  <span :class="['category-icon',item.category]" aria-hidden="true"><Icon :name="item.category"/></span>
  <div class="notification-body">
   <div class="notification-top"><span :class="['category-badge',item.category]">{{category.label}}</span><time :datetime="item.createdAt">{{ date }}</time><span v-if="!item.read" class="new-dot" aria-label="Непрочитанное"></span></div>
   <h3>{{item.title}}</h3><p>{{item.text}}</p>
   <div class="item-actions"><a v-if="item.objectId" class="text-btn" :href="'#object/'+encodeURIComponent(item.objectId)" @click.prevent="$emit('open',item)">Открыть связанный раздел <Icon name="arrow"/></a><button v-if="!item.read" class="text-btn subtle" :disabled="busy" @click="$emit('read',item.id)">Отметить прочитанным</button><span v-else class="read-label">✓ Прочитано</span></div>
  </div>
 </article>
</template>
