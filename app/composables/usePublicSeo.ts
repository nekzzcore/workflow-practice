export function usePublicSeo(title:string,description:string,path:string){
 const base=useRuntimeConfig().public.siteUrl.replace(/\/$/,'')
 const canonical=base+path
 useSeoMeta({title: title+' · WorkFlow',description,ogTitle:title+' · WorkFlow',ogDescription:description,ogUrl:canonical,ogType:'website'})
 useHead({link:[{rel:'canonical',href:canonical}]})
}
