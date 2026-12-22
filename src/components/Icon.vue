<script setup>
defineProps({name:String})
const paths={system:'M12 3 21 12 12 21 3 12z M12 8v5m0 3h.01',changes:'M4 17 10 11 14 15 20 7 M15 7h5v5',comments:'M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.5-3.5A7.5 7.5 0 1 1 20 11.5z M9 11.5h7',announcements:'M3 10v4h4l10 4V6l-10 4z M7 14l2 5h3l-2-4 M20 9v6',settings:'M4 7h16 M4 17h16 M8 4v6 M16 14v6',bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',arrow:'M7 17 17 7 M7 7h10v10',logout:'M14 4h6v16h-6 M4 12h10 M10 8l4 4-4 4'}
</script>
<template><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="paths[name]||paths.system"/></svg></template>
