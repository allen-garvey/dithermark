import { createApp } from 'vue';
import App from './app/vues/app.vue';

const containerEl = document.getElementById('app');

const app = createApp(App);
app.mount(containerEl);
