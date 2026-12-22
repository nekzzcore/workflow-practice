export default defineNuxtRouteMiddleware(async()=>{const {refresh}=useSession();if(!await refresh())return navigateTo('/login')})
