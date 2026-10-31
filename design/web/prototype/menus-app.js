import { $, load, fragment } from './menus-model.js';
import { wire } from './menus-input.js';
import { setupScenes } from './menus-scenes.js';
await load();
document.documentElement.dataset.motion = localStorage.getItem('brief.w001.motion') || 'system';
$('#menus-icons').append(fragment('icons'));
wire();
setupScenes();
