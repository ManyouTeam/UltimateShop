import { createApp } from 'vue'
import '@fontsource/jersey-10/latin.css'
import '@fontsource/jersey-10/latin-ext.css'
import '@fontsource/monocraft/latin-400.css'
import '@fontsource/monocraft/extra-400.css'
import './style.css'
import { initLocale } from './lib/i18n.ts'
import App from './App.vue'
import logo from './assets/ultimateshop.jpeg'

const favicon = document.createElement('link')
favicon.rel = 'icon'
favicon.href = logo
document.head.appendChild(favicon)
initLocale()
createApp(App).mount('#app')
