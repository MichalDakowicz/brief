import { change, announce } from './capture-state.js';
import { initPictureCrop } from './picture-crop.js';
export function initCrop() {
  return initPictureCrop({
    onAccept: (picture) => change({ picture }),
    onClose: () => document.querySelector('#editor').focus(),
    announce,
  });
}
